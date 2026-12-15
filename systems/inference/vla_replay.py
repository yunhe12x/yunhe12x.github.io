"""Offline VLA diagnostics, independent of model weights or company data.

CPU (Python 3.12, torch 2.8): python vla_replay.py
With the optional CUDA row-coverage test on Windows x64 or Linux x64:
  python -m pip install nvidia-cuda-nvrtc-cu12==12.8.93
  python vla_replay.py --gpu --output vla-data.js
Requires a compatible NVIDIA driver for --gpu. No deployment or robot I/O.
The GPU and CPU probes are separate. Neither measures a product speedup.
"""
import argparse
import ctypes as ct
import importlib.util
import json
import math
import os
from pathlib import Path
import platform
import sys

import torch
from torch import nn
from torch.profiler import ProfilerActivity, profile, record_function

STEPS = 10


class Denoise(nn.Module):
    def __init__(self):
        super().__init__()
        self.register_buffer("w", torch.arange(196).reshape(14, 14).sin() * 0.08)

    def forward(self, x, condition):
        return x - (x @ self.w + condition).tanh() * 0.03


def probe_torch():
    torch.set_num_threads(1)
    base = Denoise().eval()
    x0 = torch.arange(840).reshape(60, 14).cos() * 0.6
    conditions = [torch.arange(14).sin() * (1 - k / STEPS) for k in range(STEPS)]

    def rollout(fn, rounding=False):
        x = x0
        values = []
        for cond in conditions:
            x = fn(x, cond)
            if rounding:
                x = x.bfloat16().float()  # deliberate buffer rounding, not a compiler default
            values.append(x)
        return torch.stack(values)

    def trace(fn, rounding, name):
        # Count events in one post-warmup rollout, never use profiler time for benchmarking.
        with profile(activities=[ProfilerActivity.CPU], record_shapes=True) as prof:
            with record_function(name):
                out = rollout(fn, rounding)
        calls = {e.key: e.count for e in prof.key_averages()}
        return out, {k: calls.get(k, 0) for k in ("aten::mm", "aten::tanh", "aten::_to_copy")}

    def delta(values, ref):
        err = (values - ref).abs().flatten(1)
        return {"max": err.amax(dim=1).tolist(), "mae": err.mean(dim=1).tolist(),
                "argmax": err.argmax(dim=1).tolist()}

    result = {}
    with torch.no_grad():
        snapshots = []
        # On the reference only. Remove before compiling or profiling.
        def capture(_module, _inputs, output):
            snapshots.append(output.detach().clone())
        handle = base.register_forward_hook(capture)
        try:
            ref = rollout(base)
        finally:
            handle.remove()
        assert len(snapshots) == STEPS
        torch.testing.assert_close(torch.stack(snapshots), ref, rtol=0, atol=0)
        inputs = [x0, *snapshots[:-1]]
        for name in ("native", "eager", "aot_eager", "round", "repair"):
            fn = base
            if name != "native":
                backend = name if name in ("eager", "aot_eager") else "aot_eager"
                fn = torch.compile(base, backend=backend, fullgraph=True)
            rounded = name == "round"
            rollout(fn, rounded)  # exclude tracing and graph setup from the event counts
            out, counts = trace(fn, rounded, name)
            # Oracle-injected step: compare both paths at the SAME state.
            local = torch.stack([fn(x, c) for x, c in zip(inputs, conditions)])
            if rounded:
                local = local.bfloat16().float()
                assert (out - ref).abs().amax() > 0
            else:
                torch.testing.assert_close(out, ref, atol=1e-6, rtol=1e-6)
                torch.testing.assert_close(local, ref, atol=1e-6, rtol=1e-6)
            result[name] = {"roll": delta(out, ref), "local": delta(local, ref), "counts": counts}
            # The two maxima may occur at different coordinates. Split signed
            # errors at ONE coordinate per step, chosen by the rolling path.
            idx = torch.tensor(result[name]["roll"]["argmax"]).view(-1, 1)
            def sample(y):
                return y.flatten(1).gather(1, idx).flatten().double()
            actual, injected, reference = map(sample, (out, local, ref))
            fresh, propagated = injected - reference, actual - injected
            torch.testing.assert_close(fresh + propagated, actual - reference, rtol=0, atol=1e-12)
            torch.testing.assert_close(actual[0], injected[0], rtol=0, atol=1e-6)
            result[name]["signed"] = {"fresh": fresh.tolist(), "propagated": propagated.tolist(),
                                      "total": (actual - reference).tolist()}
            print(name, counts, "final max", result[name]["roll"]["max"][-1])
    return result


# One row, FP32, 256 threads. This independent reproducer varies logical coverage,
# not CUDA thread count. The last four positions have exp(logit) = 64, others 1.
# With the maximum subtracted first, the same weights are 1 and 1/64.
CUDA = r"""
extern "C" __global__ void replay(float *out, int n, int cover, int live) {
    __shared__ float sums[256];
    int i = threadIdx.x;
    float s = 0;
    for (int j = i; j < cover && j < n; j += 256) {
        const bool visible = j < live || j >= 968;
        const float w = !visible ? 0.f : (j >= n-4 ? 1.f : 0.015625f);
        s += w;
    }
    sums[i] = s;
    __syncthreads();
    for (int r = 128; r; r >>= 1) {
        if (i < r) sums[i] += sums[i+r];
        __syncthreads();
    }
    for (int j = i; j < cover && j < n; j += 256) {
        const bool visible = j < live || j >= 968;
        const float w = !visible ? 0.f : (j >= n-4 ? 1.f : 0.015625f);
        out[j] = w / sums[0];
    }
}
"""


def check(code):
    if code != 0:
        raise RuntimeError(f"CUDA/NVRTC return code {code}")


def compile_row():
    spec = importlib.util.find_spec("nvidia.cuda_nvrtc")
    if spec is None:
        raise RuntimeError("Install nvidia-cuda-nvrtc-cu12==12.8.93")
    root = Path(next(iter(spec.submodule_search_locations)))
    if os.name == "nt":
        folder = os.add_dll_directory(str(root / "bin"))
        builtins = ct.WinDLL(str(root / "bin" / "nvrtc-builtins64_128.dll"))
        nv = ct.WinDLL(str(root / "bin" / "nvrtc64_120_0.dll"))
    else:
        nv = ct.CDLL(str(root / "lib" / "libnvrtc.so.12"))
    program = ct.c_void_p()
    check(nv.nvrtcCreateProgram(ct.byref(program), CUDA.encode(), b"row.cu", 0, None, None))
    try:
        args = (ct.c_char_p * 1)(b"--gpu-architecture=compute_80")
        err = nv.nvrtcCompileProgram(program, 1, args)
        length = ct.c_size_t()
        if err:
            check(nv.nvrtcGetProgramLogSize(program, ct.byref(length)))
            log = ct.create_string_buffer(length.value)
            check(nv.nvrtcGetProgramLog(program, log))
            raise RuntimeError(log.value.decode())
        check(nv.nvrtcGetPTXSize(program, ct.byref(length)))
        ptx = ct.create_string_buffer(length.value)
        check(nv.nvrtcGetPTX(program, ptx))
        return ptx
    finally:
        check(nv.nvrtcDestroyProgram(ct.byref(program)))
        if os.name == "nt":
            folder.close()


def probe_gpu():
    drv = ct.WinDLL("nvcuda.dll") if os.name == "nt" else ct.CDLL("libcuda.so.1")
    ptx = compile_row()
    check(drv.cuInit(0))
    device, ctx = ct.c_int(), ct.c_void_p()
    check(drv.cuDeviceGet(ct.byref(device), 0))
    label = ct.create_string_buffer(128)
    check(drv.cuDeviceGetName(label, len(label), device))
    check(drv.cuCtxCreate_v2(ct.byref(ctx), 0, device))
    try:
        module, fn = ct.c_void_p(), ct.c_void_p()
        check(drv.cuModuleLoadData(ct.byref(module), ptx))
        check(drv.cuModuleGetFunction(ct.byref(fn), module, b"replay"))
        mem = ct.c_uint64()
        check(drv.cuMemAlloc_v2(ct.byref(mem), ct.c_size_t(1032 * 4)))
        records = []
        for prompt in (32, 128, 200):
            live = 768 + prompt
            for horizon in (55, 56, 57, 60, 64):
                n = 968 + horizon
                for full in (False, True):
                    cover = max(1024, 1 << (n - 1).bit_length()) if full else 1024
                    for fill in (0., 1 / 256):
                        out = (ct.c_float * n)(*([fill] * n))
                        size = ct.c_size_t(ct.sizeof(out))
                        check(drv.cuMemcpyHtoD_v2(mem, out, size))
                        params = (mem, ct.c_int(n), ct.c_int(cover), ct.c_int(live))
                        argv = (ct.c_void_p * 4)(*(ct.addressof(v) for v in params))
                        check(drv.cuLaunchKernel(fn, 1, 1, 1, 256, 1, 1, 0, None, argv, None))
                        check(drv.cuCtxSynchronize())
                        check(drv.cuMemcpyDtoH_v2(out, mem, size))
                        ref = 256 / (live + horizon - 4 + 256)
                        kept = min(n, cover)
                        missing = n - kept
                        hot = max(0, 4 - missing)
                        denom = live + kept - 968 - hot + 64 * hot
                        for j in range(n):
                            expected = (0 if live <= j < 968 else 64 if j >= n-4 else 1) / denom
                            assert abs(out[j] - (fill if j >= kept else expected)) < 1e-7
                        context = math.fsum(out[-4:])
                        if full or n <= cover:
                            assert abs(context-ref) < 1e-6
                        records.append(dict(prompt=prompt, horizon=horizon, cover=cover, full=full,
                                            fill=fill, mass=math.fsum(out), context=context, ref=ref,
                                            tail=list(out[-8:])))
        check(drv.cuMemFree_v2(mem))
        check(drv.cuModuleUnload(module))
        print(label.value.decode(), len(records), "GPU cases verified")
        return {"device": label.value.decode(), "rows": records}
    finally:
        check(drv.cuCtxDestroy_v2(ctx))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--gpu", action="store_true", help="Optional NVIDIA driver + NVRTC probe")
    parser.add_argument("--output", type=Path, help="Write the full website replay (requires --gpu)")
    args = parser.parse_args()
    if args.output and not args.gpu:
        parser.error("Use --gpu to include the coverage measurements")
    result = {"python": platform.python_version(), "torch": torch.__version__, "cpu": probe_torch()}
    if args.gpu:
        result["gpu"] = probe_gpu()
    if args.output:
        args.output.write_text("// Generated by vla_replay.py --gpu\nconst vlaData = " +
                               json.dumps(result, allow_nan=False, separators=(",", ":")) + ";\n",
                               encoding="utf-8", newline="\n")
