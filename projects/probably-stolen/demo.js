const slider=document.querySelector('input')
function quote(){
 const price=800+8*slider.value
 document.querySelector('#percent').textContent=slider.value+'%'
 document.querySelector('strong').textContent='₡ '+price
 document.querySelector('output').textContent='+ ₡ '+(price-680)
}
slider.oninput=quote
quote()
