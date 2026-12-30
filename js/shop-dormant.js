/* Dormant homepage shop and cart code. Kept in the repo and not loaded while the shop is closed. */
(function(){
/* ── Shop ── */
var HF='https://d8j0ntlcm91z4.cloudfront.net/user_3681BqEuWywySamoBS6St7ib1O7/';
var PRODUCTS=[
{name:"Classic Logo Tee",type:"tees",price:22,grad:"linear-gradient(135deg,#C4291C,#A31F15)",design:"Cat's Meow",sub:"Classic Tee",sizes:true,img:HF+'hf_20260725_085341_7e89e41a-d960-444d-84b3-f461b6514bde_min.webp'},
{name:"Rescue Squad Tee",type:"tees",price:25,grad:"linear-gradient(135deg,#D4A017,#B8890F)",design:"Rescue Squad",sub:"Premium Tee",sizes:true,img:HF+'hf_20260725_085341_771b6170-c84d-4ecf-a227-5fa203f34941_min.webp'},
{name:"Adopt Don't Shop Tee",type:"tees",price:22,grad:"linear-gradient(135deg,#2E7D32,#1B5E20)",design:"Adopt Don't Shop",sub:"Unisex Tee",sizes:true,img:HF+'hf_20260725_085338_b4874ae5-9e31-4527-80d8-56eb432024f7_min.webp'},
{name:"PNW Cat Lover Tee",type:"tees",price:28,grad:"linear-gradient(135deg,#8B2500,#C4291C)",design:"PNW Cat Lover",sub:"Limited Edition",sizes:true,img:HF+'hf_20260725_085338_00618bb3-0d85-4b4f-967a-9a7a9972c65d_min.webp'},
{name:"Oregon Coast Crew",type:"sweats",price:45,grad:"linear-gradient(135deg,#6A1B9A,#9C27B0)",design:"Oregon Coast",sub:"Purple Crewneck",sizes:true,img:HF+'hf_20260725_085344_9636756b-cc7a-4ae5-a2f2-f85d45310df2_min.webp'},
{name:"Cat's Meow Hoodie",type:"sweats",price:52,grad:"linear-gradient(135deg,#1E293B,#334155)",design:"Cat's Meow",sub:"Pullover Hoodie",sizes:true,img:HF+'hf_20260725_085344_037063d3-54d0-44b1-a3f2-6d164e607d2b_min.webp'},
{name:"Paw Print Sticker",type:"stickers",price:3,grad:"linear-gradient(135deg,#D4A017,#E8B830)",design:"Paw Print",sub:"Vinyl Sticker",img:HF+'hf_20260725_085323_ae286697-0edb-40a1-bef5-af5cb543d95f_min.webp'},
{name:"Logo Sticker",type:"stickers",price:4,grad:"linear-gradient(135deg,#C4291C,#E04A3E)",design:"Logo",sub:"Die-Cut Sticker",img:HF+'hf_20260725_085323_7abbc0bf-3d32-4345-a303-eb4a6fc008af_min.webp'},
{name:"Adopt Don't Shop Sticker",type:"stickers",price:5,grad:"linear-gradient(135deg,#D4A017,#C4291C)",design:"Adopt Don't Shop",sub:"Bumper Sticker",img:HF+'hf_20260725_085331_1e3fb5ac-573a-46bd-a926-cf2f48cdc8f1_min.webp'},
{name:"Logo Magnet",type:"magnets",price:6,grad:"linear-gradient(135deg,#C4291C,#D4A017)",design:"Cat's Meow",sub:"Fridge Magnet",img:HF+'hf_20260725_085347_aaa3abfd-cb05-4eb2-ac0b-9ad49fcaf4e4_min.webp'},
{name:"My Cat Runs This House",type:"magnets",price:8,grad:"linear-gradient(135deg,#D4A017,#E8B830)",design:"My Cat Runs\nThis House",sub:"Magnet",img:HF+'hf_20260725_085347_d9ace1c8-058f-4ced-96c3-e7fd640d31df_min.webp'}
];
var shopFilter='all';
function renderShop(limit){
  var items=shopFilter==='all'?PRODUCTS:PRODUCTS.filter(function(p){return p.type===shopFilter});
  var showItems=limit?items.slice(0,limit):items;
  document.getElementById('shop-grid').innerHTML=showItems.map(function(p){
    var idx=PRODUCTS.indexOf(p);
    var sizeHtml='';
    if(p.sizes)sizeHtml='<div class="size-selector"><select class="size-select" data-idx="'+idx+'"><option value="S">S</option><option value="M">M</option><option value="L" selected>L</option><option value="XL">XL</option><option value="2XL">2XL</option><option value="3XL">3XL</option></select></div>';
    var imgHtml=p.img?'<img src="'+p.img+'" alt="'+p.name+'" loading="lazy">':'';
    return '<div class="product-card" data-product-idx="'+idx+'"><div class="product-img" style="background:'+p.grad+';cursor:pointer" onclick="openProduct(PRODUCTS['+idx+'])">'+imgHtml+'<div class="design-overlay"><span class="design-text">'+p.design.replace('\n','<br>')+'</span><span class="design-sub">'+p.sub+'</span></div></div><div class="product-body"><h3>'+p.name+'</h3><span class="product-price">$'+p.price+'</span>'+sizeHtml+'<button class="btn btn--pri btn--sm btn--pill add-to-cart-btn" data-idx="'+idx+'" style="width:100%;justify-content:center"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:4px"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>Add to Cart</button></div></div>';
  }).join('');
  var shopAllBtn=document.getElementById('shop-all-btn');
  if(shopAllBtn){shopAllBtn.style.display=(limit&&items.length>limit)?'inline-flex':'none'}
}
document.getElementById('shop-tabs').addEventListener('click',function(e){
  var tab=e.target.closest('.shop-tab');if(!tab)return;
  shopFilter=tab.dataset.tab;
  document.querySelectorAll('.shop-tab').forEach(function(t){t.classList.toggle('active',t===tab)});
  renderShop(6);
});
document.addEventListener('click',function(e){
  var atcBtn=e.target.closest('.add-to-cart-btn');
  if(atcBtn){
    e.stopPropagation();
    var idx=parseInt(atcBtn.dataset.idx);
    var card=atcBtn.closest('.product-card');
    var sizeSelect=card.querySelector('.size-select');
    var size=sizeSelect?sizeSelect.value:null;
    addToCart(PRODUCTS[idx],size,1);
    return;
  }
});


/* ── Product Detail ── */
var pdOverlay=document.getElementById('product-detail');
var currentPdProduct=null;
var DESCS={
  tees:'Premium comfort tee made for cat lovers. Pre-shrunk cotton blend, relaxed fit. Wear your love for rescue cats everywhere you go.',
  sweats:'Cozy crewneck or hoodie for those chilly Oregon mornings. Fleece-lined, unisex sizing, built to last.',
  stickers:'Weather-resistant vinyl sticker — slap it on your laptop, water bottle, car, or cat carrier. Printed in Portland.',
  magnets:'Heavy-duty fridge magnet that reminds you every day: rescue cats are the best cats.'
};
function openProduct(p){
  currentPdProduct=p;
  var pdImg=document.getElementById('pd-image');
  pdImg.style.background=p.grad;
  var pdImgHtml=p.img?'<img src="'+p.img+'" alt="'+p.name+'" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0">':'';
  pdImg.innerHTML=pdImgHtml+'<div class="design-overlay"><span class="design-text">'+p.design.replace('\n','<br>')+'</span><span class="design-sub">'+p.sub+'</span></div>';
  document.getElementById('pd-name').textContent=p.name;
  document.getElementById('pd-price').textContent='$'+p.price;
  document.getElementById('pd-desc').textContent=DESCS[p.type]||'Show your support for Cat\'s Meow Cat Rescue!';
  document.getElementById('pd-qty-val').textContent='1';
  var szWrap=document.getElementById('pd-sizes');
  if(p.sizes){szWrap.style.display='';szWrap.innerHTML='<label>Select Size</label><div class="pd-size-grid">'+['S','M','L','XL','2XL','3XL'].map(function(s,i){return '<button class="pd-size-btn'+(i===2?' active':'')+'" type="button" data-size="'+s+'">'+s+'</button>'}).join('')+'</div>'}else{szWrap.style.display='none'}
  pdOverlay.classList.add('is-open');document.body.style.overflow='hidden';
}
document.getElementById('product-close').addEventListener('click',function(){pdOverlay.classList.remove('is-open');document.body.style.overflow=''});
pdOverlay.addEventListener('click',function(e){if(e.target===pdOverlay){pdOverlay.classList.remove('is-open');document.body.style.overflow=''}});
document.addEventListener('click',function(e){var sb=e.target.closest('.pd-size-btn');if(sb){sb.parentElement.querySelectorAll('.pd-size-btn').forEach(function(b){b.classList.remove('active')});sb.classList.add('active')}});
document.getElementById('pd-add-cart').addEventListener('click',function(){
  if(!currentPdProduct)return;
  var sizeBtn=document.querySelector('.pd-size-btn.active');
  var size=sizeBtn?sizeBtn.dataset.size:null;
  var qty=parseInt(document.getElementById('pd-qty-val').textContent)||1;
  addToCart(currentPdProduct,size,qty);
  pdOverlay.classList.remove('is-open');document.body.style.overflow='';
});

/* ── Shopping Cart ── */
var cart=JSON.parse(localStorage.getItem('cmcr_cart')||'[]');

function saveCart(){localStorage.setItem('cmcr_cart',JSON.stringify(cart))}

function updateCartBadge(){
  var total=cart.reduce(function(s,i){return s+i.qty},0);
  var badge=document.getElementById('cart-badge');
  if(badge){badge.textContent=total;badge.classList.toggle('has-items',total>0)}
  var cc=document.getElementById('cart-count');if(cc)cc.textContent=total;
}

function showToast(text){
  var t=document.getElementById('cart-toast');
  document.getElementById('toast-text').textContent=text;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer=setTimeout(function(){t.classList.remove('show')},2200);
}

function addToCart(product,size,qty){
  var existing=cart.find(function(i){return i.name===product.name&&i.size===size});
  if(existing){existing.qty=Math.min(10,existing.qty+qty)}
  else{cart.push({name:product.name,type:product.type,price:product.price,size:size,qty:qty,img:product.img||'',grad:product.grad,design:product.design,sub:product.sub})}
  saveCart();updateCartBadge();renderCartItems();
  showToast(product.name+' added to cart');
  playYarnKittyAnimation();
}

function removeFromCart(idx){
  cart.splice(idx,1);saveCart();updateCartBadge();renderCartItems();
}

function updateQty(idx,delta){
  cart[idx].qty=Math.max(1,Math.min(10,cart[idx].qty+delta));
  saveCart();updateCartBadge();renderCartItems();
}

function getCartTotal(){return cart.reduce(function(s,i){return s+i.price*i.qty},0)}

function renderCartItems(){
  var wrap=document.getElementById('cart-items');
  var footer=document.getElementById('cart-footer');
  if(!cart.length){
    wrap.innerHTML='<div class="cart-empty"><svg viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg><p>Your cart is empty</p><p style="font-size:.8rem;margin-top:.5rem">Browse our shop to support Cat\'s Meow!</p></div>';
    footer.style.display='none';return;
  }
  wrap.innerHTML=cart.map(function(item,i){
    var imgHtml=item.img?'<img src="'+item.img+'" alt="'+item.name+'" loading="lazy">':'';
    var sizeStr=item.size?'Size: '+item.size:'';
    return '<div class="cart-item"><div class="cart-item-img" style="background:'+item.grad+'">'+imgHtml+'<div class="ci-overlay"><span>'+item.design+'</span></div></div><div class="cart-item-info"><div class="cart-item-name">'+item.name+'</div><div class="cart-item-meta">'+sizeStr+'</div><div class="cart-item-controls"><div class="qty-control"><button class="qty-btn" onclick="updateQty('+i+',-1)">−</button><span class="qty-val">'+item.qty+'</span><button class="qty-btn" onclick="updateQty('+i+',1)">+</button></div><span class="cart-item-price">$'+(item.price*item.qty)+'</span></div><span class="cart-item-remove" onclick="removeFromCart('+i+')">Remove</span></div></div>';
  }).join('');
  var total=getCartTotal();
  document.getElementById('cart-subtotal').textContent='$'+total;
  document.getElementById('cart-total').textContent='$'+total;
  footer.style.display='';
}

function openCart(){
  var drawer=document.getElementById('cart-drawer');
  drawer.classList.remove('checkout-mode');
  document.getElementById('order-success').style.display='none';
  document.getElementById('checkout-view').style.display='';
  document.getElementById('cart-items').style.display='';
  document.getElementById('cart-footer').style.display='';
  renderCartItems();
  document.getElementById('cart-overlay').classList.add('is-open');
  document.body.style.overflow='hidden';
}

function closeCart(){
  document.getElementById('cart-overlay').classList.remove('is-open');
  document.getElementById('cart-drawer').classList.remove('checkout-mode');
  document.body.style.overflow='';
}

document.getElementById('cart-close').addEventListener('click',closeCart);
document.getElementById('cart-overlay').addEventListener('click',function(e){if(e.target===this)closeCart()});

document.getElementById('cart-clear').addEventListener('click',function(){
  cart=[];saveCart();updateCartBadge();renderCartItems();showToast('Cart cleared');
});
window.addEventListener('DOMContentLoaded',function(){
  var ct=document.getElementById('cart-toggle');
  if(ct) ct.addEventListener('click',openCart);
});

document.getElementById('cart-checkout-btn').addEventListener('click',function(){
  document.getElementById('cart-drawer').classList.add('checkout-mode');
  var summary=document.getElementById('checkout-summary');
  var html=cart.map(function(i){return '<div class="checkout-summary-line"><span>'+i.name+(i.size?' ('+i.size+')':'')+ ' x'+i.qty+'</span><span>$'+(i.price*i.qty)+'</span></div>'}).join('');
  html+='<div class="checkout-summary-total"><span>Total</span><span>$'+getCartTotal()+'</span></div>';
  summary.innerHTML=html;
});

document.getElementById('checkout-back').addEventListener('click',function(){
  document.getElementById('cart-drawer').classList.remove('checkout-mode');
});

document.getElementById('checkout-submit').addEventListener('click',function(){
  var name=document.getElementById('co-name').value.trim();
  var email=document.getElementById('co-email').value.trim();
  if(!name||!email){showToast('Please fill in name and email');return}
  var phone=document.getElementById('co-phone').value.trim();
  var address=document.getElementById('co-address').value.trim();
  var city=document.getElementById('co-city').value.trim();
  var state=document.getElementById('co-state').value.trim();
  var zip=document.getElementById('co-zip').value.trim();
  var notes=document.getElementById('co-notes').value.trim();
  var orderLines=cart.map(function(i){return i.name+(i.size?' ('+i.size+')':'')+' x'+i.qty+' — $'+(i.price*i.qty)}).join('\n');
  var body='NEW ORDER from Cat\'s Meow Shop\n\n'+'Customer: '+name+'\nEmail: '+email+(phone?'\nPhone: '+phone:'')+(address?'\nShip to: '+address+', '+city+', '+state+' '+zip:'')+'\n\nItems:\n'+orderLines+'\n\nTotal: $'+getCartTotal()+(notes?'\n\nNotes: '+notes:'');
  var mailto='mailto:catsmeowcatrescue@gmail.com?subject='+encodeURIComponent('Shop Order from '+name)+'&body='+encodeURIComponent(body);
  window.open(mailto,'_blank');
  document.getElementById('checkout-view').style.display='none';
  document.getElementById('order-success').style.display='';
  cart=[];saveCart();updateCartBadge();
});

updateCartBadge();

/* ── Floating Hero Paws ── */
(function(){
  var container=document.getElementById('hero-paws');if(!container)return;
  if(window.matchMedia('(max-width:960px)').matches)return;
  var start=function(){
  var pawSVG='<svg viewBox="0 0 60 56" fill="rgba(255,255,255,.8)"><path d="M30 28c-8 0-16 5-16 14 0 6 5 12 16 12s16-6 16-12c0-9-8-14-16-14z"/><ellipse cx="14" cy="16" rx="6" ry="7"/><ellipse cx="26" cy="10" rx="5.5" ry="6.5"/><ellipse cx="34" cy="10" rx="5.5" ry="6.5"/><ellipse cx="46" cy="16" rx="6" ry="7"/></svg>';
  for(var i=0;i<12;i++){
    var paw=document.createElement('div');paw.className='hero-paw';paw.innerHTML=pawSVG;
    var size=14+Math.floor(i*2.3)%16;
    paw.style.cssText='left:'+(5+((i*17+7)%90))+'%;width:'+size+'px;animation-duration:'+(8+i%7*2)+'s;animation-delay:-'+(i*1.3)+'s;opacity:'+(0.03+i%3*0.015)+';transform:rotate('+(i*37%360)+'deg)';
    container.appendChild(paw);
  }
  };
  if('requestIdleCallback' in window) requestIdleCallback(start);
  else setTimeout(start, 1);
})();

/* ── Kitten Yarn Cart Animation ── */
var yarnAnimating=false;
function playYarnKittyAnimation(){
  if(yarnAnimating)return;
  yarnAnimating=true;
  var stage=document.createElement('div');
  stage.className='yarn-kitty-stage';
  var isMobile=window.innerWidth<=960;
  var ballSize=isMobile?50:100;
  var catImg=new Image();
  catImg.src='https://d8j0ntlcm91z4.cloudfront.net/user_3681BqEuWywySamoBS6St7ib1O7/hf_20260725_233143_95068757-9134-437d-8511-9e445fa601bc_min.png';
  catImg.alt='Playful kitty chasing yarn';
  var ballSvg='<svg viewBox="0 0 40 40" width="'+ballSize+'" height="'+ballSize+'"><circle cx="20" cy="20" r="18" fill="#B22222"/><circle cx="20" cy="20" r="18" fill="none" stroke="#8B1A1A" stroke-width="1"/><path d="M8 14 Q20 8 32 14" fill="none" stroke="#D43030" stroke-width="2"/><path d="M6 22 Q20 28 34 22" fill="none" stroke="#D43030" stroke-width="2"/><path d="M14 6 Q8 20 14 34" fill="none" stroke="#D43030" stroke-width="1.5"/><path d="M26 6 Q32 20 26 34" fill="none" stroke="#D43030" stroke-width="1.5"/><circle cx="20" cy="20" r="18" fill="none" stroke="#E8B830" stroke-width="1.5" stroke-dasharray="4 6" opacity=".6"/></svg>';
  var kitty=document.createElement('div');
  kitty.className='yarn-kitty';
  kitty.appendChild(catImg);
  var ball=document.createElement('div');
  ball.className='yarn-ball';
  ball.innerHTML=ballSvg;
  ball.style.right='-60px';
  var trail=document.createElement('div');
  trail.className='yarn-trail';
  var svgNS='http://www.w3.org/2000/svg';
  var trailSvg=document.createElementNS(svgNS,'svg');
  trailSvg.setAttribute('viewBox','0 0 2000 16');
  trailSvg.setAttribute('preserveAspectRatio','none');
  trailSvg.style.width='100%';trailSvg.style.height='16px';
  var wavyPath='M0,8';
  for(var w=0;w<100;w++){wavyPath+=' Q'+(w*20+10)+','+(w%2===0?2:14)+' '+(w*20+20)+',8';}
  var p1=document.createElementNS(svgNS,'path');
  p1.setAttribute('d',wavyPath);p1.setAttribute('fill','none');
  p1.setAttribute('stroke','#B22222');p1.setAttribute('stroke-width','3.5');
  p1.setAttribute('stroke-linecap','round');p1.setAttribute('opacity','0.8');
  var p2=document.createElementNS(svgNS,'path');
  p2.setAttribute('d',wavyPath);p2.setAttribute('fill','none');
  p2.setAttribute('stroke','#E8B830');p2.setAttribute('stroke-width','2');
  p2.setAttribute('stroke-linecap','round');p2.setAttribute('opacity','0.5');
  p2.setAttribute('stroke-dasharray','8 12');
  trailSvg.appendChild(p1);trailSvg.appendChild(p2);
  trail.appendChild(trailSvg);
  stage.appendChild(trail);
  stage.appendChild(ball);
  stage.appendChild(kitty);
  document.body.appendChild(stage);
  var dur=4500;
  kitty.style.animation='kittyRunIn '+dur+'ms cubic-bezier(.25,.1,.25,1) forwards, kittyBounce 400ms ease-in-out infinite';
  ball.style.animation='yarnRoll '+dur+'ms cubic-bezier(.25,.1,.25,1) forwards';
  trail.style.animation='yarnTrail '+(dur*0.6)+'ms '+(dur*0.1)+'ms ease-out forwards';
  setTimeout(function(){
    openCart();
  },dur*0.4);
  setTimeout(function(){
    stage.style.transition='opacity .5s';
    stage.style.opacity='0';
    setTimeout(function(){
      document.body.removeChild(stage);
      yarnAnimating=false;
    },500);
  },dur+300);
}

/* ── Expose globals for onclick handlers ── */
window.PRODUCTS=PRODUCTS;
window.openProduct=openProduct;
window.addToCart=addToCart;
window.removeFromCart=removeFromCart;
window.updateQty=updateQty;
window.openCart=openCart;
window.closeCart=closeCart;


})();
