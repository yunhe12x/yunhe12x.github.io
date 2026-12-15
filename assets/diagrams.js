// Small isometric ink drawings for the four system entry points.
(() => {
  const repeat = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
  const at = (x,y,s) => '<g transform="translate('+x+' '+y+')">'+s+'</g>';
  const path = (d, cls='wire') => '<path class="'+cls+'" d="'+d+'"/>';
  const dot = (x,y,r,cls='full') => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+cls+'"/>';
  // Top diamond, left and right walls. Origin at the centre of the top face.
  function block(w,h,top='light',left='mid',right='deep') {
    const a=w/2;
    return '<path class="'+left+'" d="M-'+w+' 0L0 '+a+'v'+h+'L-'+w+' '+h+'Z"/>'+
      '<path class="'+right+'" d="M0 '+a+'L'+w+' 0v'+h+'L0 '+(a+h)+'Z"/>'+
      '<path class="'+top+'" d="M0 -'+a+'L'+w+' 0L0 '+a+'L-'+w+' 0Z"/>';
  }
  function training() {
    const rack=block(21,51,'light','light','mid')+
      repeat(6,i=>at(0,4+i*7.7,path('M-18 0L-3 7.5')+dot(-5,4,.8)+path('M3 8L17 1','ghost')))+
      path('M-10 -1L0 -6L10 -1M-10 2L0 -3L10 2','ghost');
    return path('M13 131L111 82L211 132L113 181Z M12 138l98 49 100-50','ghost')+
      at(111,54,rack)+at(56,82,rack)+at(166,82,rack)+at(111,110,rack)+
      path('M56 82V56L111 28L166 56V82 M111 110V84L56 56 M111 84L166 56','wire')+
      path('M111 54V12M111 110V12M56 82V57L111 29L166 57V82','flow')+
      at(111,25,block(17,8,'light','mid','deep'))+dot(56,56,3)+dot(166,56,3)+dot(111,84,3);
  }
  function robot() {
    const hinge=(x,y,r)=>at(x,y,dot(4,-2,r,'deep')+dot(0,0,r,'light')+dot(0,0,r*.62,'mid')+dot(0,0,r*.25,'full'));
    return path('M10 129L102 83L214 139L122 185Z M39 145l92-46M80 164l92-46M45 112l112 56M79 95l112 56','ghost')+
      at(66,127,block(39,7))+
      '<path d="M42 113v12a24 11 0 0 0 48 0v-12" class="mid"/><ellipse cx="66" cy="113" rx="24" ry="11"/>'+
      path('M51 113V95L65 86L83 95V113Q64 124 51 113Z','deep')+
      path('M51 90L87 29L103 30L113 46L76 110Z','mid')+
      path('M52 93L86 33L102 47L70 99Z','light')+
      path('M69 84L86 54 M64 83L81 53','wire')+
      hinge(63,99,14)+
      path('M91 26L106 23L170 57L171 77L151 81L84 46Z','mid')+
      path('M89 27L158 63L151 81L84 46Z','light')+
      path('M110 48l32 17M109 52l32 17')+hinge(94,37,15)+
      path('M151 67L172 66V90L163 98L151 92Z','deep')+hinge(157,69,12)+
      path('M154 87l10 4v11l-10-4Z','light')+path('M164 91l9-5v11l-9 5Z','mid')+
      path('M154 97l-9 5v12l5 3v-11l8-5M168 100l9 5v13l-5 3v-12l-9-5','mid')+
      at(161,128,block(14,14,'light','deep','full'))+path('M161 109v12 M146 121l-19 10M177 126l16-8','ghost')+
      path('M27 77C18 32 45 12 76 18 M133 15Q190 20 193 76','flow')+path('M185 69l8 7 6-9');
  }
  function chip() {
    const pins=repeat(10,i=>at(i*6,i*3,path('M0 0v8l-9 5')));
    return path('M10 120L110 70L210 120L110 170Z M10 128l100 50 100-50','ghost')+
      at(46,110,pins)+'<g transform="translate(174 110) scale(-1 1)">'+pins+'</g>'+
      at(110,91,block(79,12))+at(110,80,block(70,7,'mid','mid','deep'))+
      repeat(9,i=>at(0,i*3,path('M50 80l-14 7M170 80l14 7','ghost')))+
      path('M61 76V51M159 76V51M110 101V76M110 52V27','flow')+
      at(110,52,block(55,10,'light','mid','deep'))+
      repeat(4,i=>repeat(4,j=>at(110+(i-j)*12,34+(i+j)*6,block(10,3,(i+j)%3?'mid':'full'))))+
      path('M27 76l29-14M164 62l29 14M34 65l21-10M165 55l21 10','ghost')+
      dot(27,76,2.5)+dot(193,76,2.5);
  }
  function agent() {
    const node=(x,y,icon)=>at(x,y,block(29,12)+at(0,-3,icon));
    return path('M7 111l103-53 103 53-103 52Z M7 121l103 52 103-52','ghost')+
      path('M40 96L110 61L180 96L110 131Z M110 61v70')+
      path('M40 88L110 53L180 88L110 123Z M110 53v70','flow')+
      path('M72 66l9 1-5 7M144 65l6 8-9-1M150 107l-9 1 5-7M75 110l-6-8 9 1')+
      node(110,47,path('M-12 0l12-6 12 6-12 6Z','deep')+dot(0,0,3,'light'))+
      node(39,84,path('M-11 0L-1-5M-5 3l10-5M1 6l10-5'))+
      node(180,84,path('M-7 2l-5-3 7-4M7-2l5 3-7 4M-4 5L4-5'))+
      at(110,118,block(29,12,'mid','deep','full')+path('M-10 -2l7 5 14-11'))+
      dot(110,87,4,'mid')+dot(110,87,1)+
      path('M110 145v12L13 108V75l58-29')+
      path('M60 46h11l-6 9')+dot(13,108,3);
  }
  const drawings = {training,robot,chip,agent};
  for (const el of document.querySelectorAll('[data-drawing]')) {
    const id = el.dataset.drawing;
    const grid = repeat(15,i=>repeat(13,j=>dot(12+14*i,10+14*j,.72)));
    el.innerHTML='<svg viewBox="0 0 220 193" aria-hidden="true"><g opacity=".18" stroke="none">'+grid+'</g>'+drawings[id]()+'</svg>';
  }
})();
