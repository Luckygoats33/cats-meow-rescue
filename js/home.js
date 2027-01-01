function sendToRescue(payload, form){
  var ready=window.cmcrSubmit?Promise.resolve():(window.cmcrLoadForm?window.cmcrLoadForm():Promise.reject(new Error('Form helper missing')));
  return ready.then(function(){return window.cmcrSubmit(payload, form)}).then(function(r){
    return r.text().then(function(text){
      var data={};
      try{data=JSON.parse(text)}catch(err){data={message:text}}
      if(!r.ok || data.success!==true){
        throw new Error(data.message||('Send failed ('+r.status+')'));
      }
      return data;
    });
  });
}
function formErrorMessage(err, fallback){
  var msg=err&&err.message?String(err.message).trim():'';
  if(msg && msg.indexOf('Send failed')!==0)return msg;
  return fallback;
}
var cmcrScrollLocks=0;
window.cmcrLockScroll=function(){
  cmcrScrollLocks++;
  document.body.style.overflow='hidden';
};
window.cmcrUnlockScroll=function(){
  cmcrScrollLocks=Math.max(0,cmcrScrollLocks-1);
  if(!cmcrScrollLocks)document.body.style.overflow='';
};
window.cmcrUiBusy=function(){
  var donate=document.getElementById('donate-modal');
  if(donate&&donate.classList.contains('is-open'))return true;
  var nl=document.getElementById('nl-overlay');
  if(nl&&(nl.classList.contains('show')||nl.style.display==='flex'))return true;
  var nav=document.getElementById('mobile-nav');
  if(nav&&nav.classList.contains('is-open'))return true;
  var search=document.getElementById('site-search');
  if(search&&search.classList.contains('is-open'))return true;
  var active=document.activeElement;
  if(active&&/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))return true;
  return false;
};
function headerOffset(){
  var header=document.getElementById('site-header');
  return (header?header.offsetHeight:72)+12;
}
function revealForScroll(target){
  var node=target;
  while(node&&node!==document.body){
    if(node.classList){
      node.classList.add('is-visible');
      node.style.contentVisibility='visible';
    }
    node=node.parentElement;
  }
}
var hashLock=null;
var hashLockUntil=0;
var hashObserver=null;
function userTookScroll(){
  hashLock=null;
  hashLockUntil=0;
  if(hashObserver){hashObserver.disconnect();hashObserver=null;}
}
function jumpToTarget(target){
  var top=target.getBoundingClientRect().top+window.pageYOffset-headerOffset();
  window.scrollTo({top:Math.max(0,top),behavior:'auto'});
}
function watchHashTarget(target){
  if(hashObserver)hashObserver.disconnect();
  if(!('ResizeObserver' in window))return;
  hashObserver=new ResizeObserver(function(){
    if(!hashLock||Date.now()>hashLockUntil)return;
    jumpToTarget(target);
  });
  var widget=document.querySelector('#cats pet-scroller');
  var cats=document.getElementById('cats');
  if(widget)hashObserver.observe(widget);
  if(cats)hashObserver.observe(cats);
  hashObserver.observe(document.body);
}
function scrollToHash(id,smooth){
  if(!id||id==='#')return false;
  var target=document.querySelector(id);
  if(!target)return false;
  revealForScroll(target);
  document.querySelectorAll('main > section, .section, .mission').forEach(function(section){
    section.style.contentVisibility='visible';
  });
  hashLock=id;
  hashLockUntil=Date.now()+12000;
  jumpToTarget(target);
  var tries=0;
  function settle(){
    if(hashLock!==id)return;
    tries++;
    var delta=Math.abs(target.getBoundingClientRect().top-headerOffset());
    if(delta>8&&tries<40){
      jumpToTarget(target);
      requestAnimationFrame(settle);
    }
  }
  requestAnimationFrame(settle);
  setTimeout(function(){if(hashLock===id)jumpToTarget(target)},400);
  setTimeout(function(){if(hashLock===id)jumpToTarget(target)},1200);
  setTimeout(function(){if(hashLock===id)jumpToTarget(target)},2500);
  setTimeout(function(){if(hashLock===id)jumpToTarget(target)},4500);
  watchHashTarget(target);
  return true;
}
function handleIncomingHash(){
  var params=new URLSearchParams(location.search);
  if(params.get('donate')==='1'&&typeof window.openDonate==='function'){
    window.openDonate();
    return;
  }
  if(location.hash)scrollToHash(location.hash,false);
}

(function(){
      var loaded=false;
      function loadPetfinder(){
        if(loaded)return;
        loaded=true;
        var widget=document.querySelector('#cats pet-scroller');
        if(!widget)return;
        var s=document.createElement('script');
        s.src='https://www.petfinder.com/pet-scroller.bundle.js';
        widget.parentNode.insertBefore(s, widget);
      }
      function catsNearViewport(){
        var section=document.getElementById('cats');
        if(!section)return false;
        var rect=section.getBoundingClientRect();
        return rect.top < (window.innerHeight + 500) && rect.bottom > -200;
      }
      function maybeLoad(){
        if(location.hash === '#cats' || location.hash === '#application' || catsNearViewport()) loadPetfinder();
      }
      if(location.hash === '#cats' || location.hash === '#application') loadPetfinder();
      window.addEventListener('hashchange', maybeLoad);
      if('IntersectionObserver' in window){
        var section=document.getElementById('cats');
        if(section){
          var io=new IntersectionObserver(function(entries){
            if(entries.some(function(entry){return entry.isIntersecting;})){
              io.disconnect();
              loadPetfinder();
            }
          },{rootMargin:'500px 0px'});
          io.observe(section);
        }
      }
      ['pointerdown','keydown','touchstart'].forEach(function(evt){
        window.addEventListener(evt, loadPetfinder, {once:true, passive:true});
      });
    })();

(function(){
      var target=document.getElementById('events')||document.querySelector('.fb-page');
      var loaded=false;
      function loadFacebook(){
        if(loaded)return;
        loaded=true;
        var s=document.createElement('script');
        s.src='https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v26.0';
        s.async=true;
        s.defer=true;
        s.crossOrigin='anonymous';
        document.body.appendChild(s);
      }
      if('IntersectionObserver' in window && target){
        var io=new IntersectionObserver(function(entries){
          if(entries.some(function(entry){return entry.isIntersecting})){
            io.disconnect();
            loadFacebook();
          }
        },{rootMargin:'300px 0px'});
        io.observe(target);
      }else{
        loadFacebook();
      }
    })();

(function(){
      var grid=document.getElementById('cal-grid');
      var label=document.getElementById('cal-label');
      var prev=document.getElementById('cal-prev');
      var next=document.getElementById('cal-next');
      if(!grid||!label||!prev||!next)return;
      var view=new Date();
      view.setDate(1);
      var today=new Date();
      function render(){
        var year=view.getFullYear();
        var month=view.getMonth();
        label.textContent=view.toLocaleString('en-US',{month:'long',year:'numeric'});
        var firstDow=new Date(year,month,1).getDay();
        var days=new Date(year,month+1,0).getDate();
        var html='';
        var i;
        for(i=0;i<firstDow;i++) html+='<span class="cal-day" aria-hidden="true"></span>';
        for(var d=1;d<=days;d++){
          var isToday=year===today.getFullYear()&&month===today.getMonth()&&d===today.getDate();
          html+='<span class="cal-day'+(isToday?' is-today':'')+'"'+(isToday?' aria-current="date"':'')+'>'+d+'</span>';
        }
        grid.innerHTML=html;
      }
      prev.addEventListener('click',function(){view.setMonth(view.getMonth()-1);render()});
      next.addEventListener('click',function(){view.setMonth(view.getMonth()+1);render()});
      if('requestIdleCallback' in window) requestIdleCallback(render, {timeout: 1500});
      else setTimeout(render, 1);
    })();

(function(){
/* ── Application Form ── */
function fieldVal(id){var el=document.getElementById(id);return el?String(el.value).trim():''}
function showFormError(id,msg){
  var el=document.getElementById(id);
  if(!el)return;
  el.textContent=msg||'';
  el.classList.toggle('is-visible',!!msg);
}
function validateStep(stepEl){
  if(!stepEl)return true;
  stepEl.classList.add('was-validated');
  var fields=stepEl.querySelectorAll('input,select,textarea');
  for(var i=0;i<fields.length;i++){
    if(!fields[i].checkValidity()){
      fields[i].reportValidity();
      fields[i].focus();
      return false;
    }
  }
  return true;
}
function collectAdoptPayload(){
  return {
    name:fieldVal('f-name'),
    email:fieldVal('f-email'),
    phone:fieldVal('f-phone'),
    city:fieldVal('f-city'),
    housing:fieldVal('f-housing'),
    pets:fieldVal('f-pets'),
    adults:fieldVal('f-adults'),
    kids:fieldVal('f-kids'),
    indoor:fieldVal('f-indoor'),
    preferred_age:fieldVal('f-age'),
    preferred_gender:fieldVal('f-gender'),
    vibe:fieldVal('f-vibe'),
    specific_cat:fieldVal('f-specific'),
    experience:fieldVal('f-exp'),
    vet:fieldVal('f-vet'),
    why:fieldVal('f-why'),
    _honey:fieldVal('f-company')
  };
}
var totalSteps=4,currentStep=0;
function updateProgress(){
  var html='';
  for(var i=0;i<totalSteps;i++){
    var cls=i<currentStep?'done':i===currentStep?'current':'';
    html+='<div class="app-step-dot '+cls+'"></div>';
  }
  document.getElementById('app-progress').innerHTML=html;
}
function goToAdoptStep(next){
  var steps=document.querySelectorAll('#adopt-form .form-step');
  if(!steps[currentStep]||!steps[next])return;
  steps[currentStep].classList.remove('active');
  currentStep=next;
  steps[currentStep].classList.add('active');
  if(currentStep===4){
    document.getElementById('app-progress').style.display='none';
  }else{
    document.getElementById('app-progress').style.display='';
    updateProgress();
    var focusable=steps[currentStep].querySelector('input,select,textarea');
    if(focusable)focusable.focus();
  }
}
function submitAdoptForm(){
  var step=document.querySelector('#adopt-form .form-step.active');
  showFormError('adopt-error','');
  if(!validateStep(step))return;
  var btn=document.getElementById('btn-submit');
  var payload=collectAdoptPayload();
  if(payload._honey)return;
  btn.disabled=true;
  var prev=btn.textContent;
  btn.textContent='Sending...';
  sendToRescue(payload, document.getElementById('adopt-form')).then(function(){
    goToAdoptStep(4);
    launchConfetti();
  }).catch(function(err){
    showFormError('adopt-error', formErrorMessage(err, 'We could not send your application. Please try again or email catsmeowcatrescue@gmail.com.'));
    btn.disabled=false;
    btn.textContent=prev;
  });
}
document.getElementById('adopt-form').addEventListener('submit',function(e){
  e.preventDefault();
  if(currentStep===3){submitAdoptForm();return}
  var step=document.querySelector('#adopt-form .form-step.active');
  if(!validateStep(step))return;
  goToAdoptStep(currentStep+1);
});
document.getElementById('adopt-form').addEventListener('click',function(e){
  if(e.target.closest('.btn-next')){
    var step=document.querySelector('#adopt-form .form-step.active');
    if(!validateStep(step))return;
    goToAdoptStep(currentStep+1);
  }
  if(e.target.closest('.btn-prev')){
    goToAdoptStep(currentStep-1);
  }
});
updateProgress();

document.getElementById('contact-form').addEventListener('submit',function(e){
  e.preventDefault();
  var form=e.currentTarget;
  showFormError('contact-error','');
  if(!validateStep(form))return;
  var btn=document.getElementById('contact-submit');
  var payload={
    name:fieldVal('c-name'),
    email:fieldVal('c-email'),
    subject:fieldVal('c-subject'),
    message:fieldVal('c-message'),
    _honey:fieldVal('c-company')
  };
  if(payload._honey){return}
  btn.disabled=true;
  var prev=btn.textContent;
  btn.textContent='Sending...';
  sendToRescue(payload, form).then(function(){
    form.hidden=true;
    var ok=document.getElementById('contact-success');
    if(ok)ok.hidden=false;
  }).catch(function(err){
    showFormError('contact-error', formErrorMessage(err, 'We could not send your message. Please try again or email catsmeowcatrescue@gmail.com.'));
    btn.disabled=false;
    btn.textContent=prev;
  });
});

var pageNl=document.getElementById('page-nl-form');
if(pageNl){
  pageNl.addEventListener('submit',function(e){
    e.preventDefault();
    showFormError('page-nl-error','');
    if(!pageNl.checkValidity()){pageNl.reportValidity();return}
    var email=fieldVal('page-nl-email');
    var honey=fieldVal('page-nl-company');
    if(honey)return;
    if(!document.getElementById('page-nl-age').checked){
      showFormError('page-nl-error','Please confirm you are 13 or older.');
      return;
    }
    var btn=pageNl.querySelector('button[type="submit"]');
    btn.disabled=true;
    var prev=btn.textContent;
    btn.textContent='Sending...';
    sendToRescue({email:email,age_confirmed:'13 or older',_honey:honey}, pageNl).then(function(){
      btn.textContent='Subscribed!';
    }).catch(function(err){
      showFormError('page-nl-error', formErrorMessage(err, 'We could not subscribe you. Please try again or email catsmeowcatrescue@gmail.com.'));
      btn.disabled=false;
      btn.textContent=prev;
    });
  });
}

/* ── Mobile Nav ── */


/* ── Header scroll ── */
window.addEventListener('scroll',function(){
  var header=document.getElementById('site-header');
  if(header)header.classList.toggle('scrolled',window.scrollY>30);
  var bar=document.getElementById('mobile-bottom-bar');
  if(bar){var footer=document.querySelector('.site-footer');if(footer){var ft=footer.getBoundingClientRect().top;bar.style.opacity=ft<window.innerHeight?'0':'1';bar.style.pointerEvents=ft<window.innerHeight?'none':'auto'}}
  var btt=document.getElementById('back-to-top');if(btt){btt.classList.toggle('visible',window.scrollY>600)}
},{passive:true});

/* ── Scroll reveal ── */
if('IntersectionObserver' in window){
  var obs=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting){entry.target.classList.add('is-visible');obs.unobserve(entry.target)}})},{threshold:.06,rootMargin:'0px 0px -30px 0px'});
  document.querySelectorAll('.reveal').forEach(function(el){obs.observe(el)});
}else{document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('is-visible')})}

/* ── Smooth scroll ── */
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href^="#"]');
  if(!a)return;
  var id=a.getAttribute('href');
  if(!id||id==='#')return;
  if(a.hasAttribute('data-donate-trigger'))return;
  if(id==='#help'&&!a.closest('.site-footer')&&!a.closest('.form-success'))return;
  if(!document.querySelector(id))return;
  e.preventDefault();
  if(history.pushState)history.pushState(null,'',id);
  scrollToHash(id,true);
});
window.addEventListener('hashchange',function(){handleIncomingHash()});
window.addEventListener('load',function(){handleIncomingHash()});
setTimeout(handleIncomingHash,0);
['wheel','touchmove'].forEach(function(evt){
  window.addEventListener(evt,function(){
    if(!hashLock)return;
    userTookScroll();
  },{passive:true});
});
window.addEventListener('keydown',function(e){
  if(!hashLock)return;
  if(/^(Arrow|Page|Home|End| |Space)/.test(e.key) || e.key===' ' || e.key==='Spacebar') userTookScroll();
});

/* ── Donate Modal ── */
var donateModal=document.getElementById('donate-modal');
function openDonate(e){if(e)e.preventDefault();if(!donateModal.classList.contains('is-open')){donateModal.classList.add('is-open');window.cmcrLockScroll();var closeBtn=document.getElementById('donate-close');if(closeBtn)closeBtn.focus()}}
function closeDonate(){if(!donateModal.classList.contains('is-open'))return;donateModal.classList.remove('is-open');window.cmcrUnlockScroll()}
window.openDonate=openDonate;
document.getElementById('donate-close').addEventListener('click',closeDonate);
donateModal.addEventListener('click',function(e){if(e.target===donateModal)closeDonate()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&donateModal.classList.contains('is-open'))closeDonate()});
function getDonateAmount(){
  var raw=fieldVal('custom-amount').replace(/[^0-9.]/g,'');
  var custom=parseFloat(raw);
  if(custom>0)return custom;
  var active=document.querySelector('.donate-amt.active');
  var chip=active?parseFloat(active.getAttribute('data-amt')):NaN;
  return chip>0?chip:50;
}
function donateNote(){
  var sel=document.getElementById('donate-fund');
  var fund=sel?sel.value:'';
  var note="Donation to Cat's Meow Cat Rescue";
  if(fund && fund!=="Where it's needed most") note+=' — '+fund;
  return note;
}
function updateDonateLinks(){
  var amt=getDonateAmount();
  var venmo=document.getElementById('donate-venmo');
  if(!venmo)return;
  venmo.href='https://venmo.com/CatsMeowCatRescue?txn=pay&amount='+encodeURIComponent(String(amt))+'&note='+encodeURIComponent(donateNote());
}
document.querySelectorAll('.donate-amounts').forEach(function(wrap){wrap.addEventListener('click',function(e){
  var btn=e.target.closest('.donate-amt');if(!btn)return;
  wrap.querySelectorAll('.donate-amt').forEach(function(b){b.classList.remove('active')});
  btn.classList.add('active');
  document.getElementById('custom-amount').value='';
  updateDonateLinks();
})});
var customAmt=document.getElementById('custom-amount');
if(customAmt){
  customAmt.addEventListener('input',function(){
    if(this.value.replace(/[^0-9.]/g,'')){
      document.querySelectorAll('.donate-amt').forEach(function(b){b.classList.remove('active')});
    }
    updateDonateLinks();
  });
}
var donateFund=document.getElementById('donate-fund');
if(donateFund) donateFund.addEventListener('change',updateDonateLinks);
updateDonateLinks();
function attachDonateTriggers(){
  document.querySelectorAll('a[href="#help"],a[data-donate-trigger],a[href="mailto:catsmeowcatrescue@gmail.com?subject=Donation"]').forEach(function(a){
    if(a.closest('.site-footer')||a.closest('.form-success')||a._donateAttached)return;
    a._donateAttached=true;
    a.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();openDonate();return false});
  });
}
attachDonateTriggers();
window.addEventListener('DOMContentLoaded',attachDonateTriggers);

/* ── Confetti Celebration ── */
/* ── Forms on the old GitHub copy ──
   catsmeowcatrescue.com sends its forms through its own service. That service does not accept
   the github.io address, so here each form opens the visitor's email app with the message filled in. */
if(/\.github\.io$/.test(location.hostname)){
  window.cmcrSubmit=function(payload, form){
    var adoption=(form&&form.id==='adopt-form')||payload.subject==='Adoption Inquiry';
    var to=adoption?'cmcr.applications@gmail.com':'catsmeowcatrescue@gmail.com';
    var newsletter=form&&/nl-form$/.test(form.id);
    var subject=newsletter?'Newsletter signup':(payload.subject||'Adoption Inquiry');
    var body=Object.keys(payload).filter(function(k){return k.charAt(0)!=='_'&&payload[k]}).map(function(k){return k.replace(/_/g,' ')+': '+payload[k]}).join('\r\n');
    window.location.href='mailto:'+to+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    return Promise.reject(new Error('Your email app should open with this message ready. Press Send there to finish. If nothing opened, email '+to+'.'));
  };
  (function(){
    var form=document.getElementById('nl-form');
    if(!form||document.getElementById('nl-error'))return;
    var p=document.createElement('p');p.className='form-error';p.id='nl-error';p.setAttribute('role','alert');form.appendChild(p);
  })();
}

function launchConfetti(){
  var stage=document.createElement('div');
  stage.className='confetti-stage';
  var colors=['#B22222','#D4A017','#FF6B81','#45B7D1','#96CEB4','#F9CA24','#E85D5D'];
  var pawSvg='<svg viewBox="0 0 60 56"><path d="M30 28c-8 0-16 5-16 14 0 6 5 12 16 12s16-6 16-12c0-9-8-14-16-14z"/><ellipse cx="14" cy="16" rx="6" ry="7"/><ellipse cx="26" cy="10" rx="5.5" ry="6.5"/><ellipse cx="34" cy="10" rx="5.5" ry="6.5"/><ellipse cx="46" cy="16" rx="6" ry="7"/></svg>';
  for(var i=0;i<60;i++){
    var p=document.createElement('div');
    p.className='confetti-piece';
    var isPaw=Math.random()<0.3;
    var isHeart=!isPaw&&Math.random()<0.3;
    if(isPaw){
      p.classList.add('paw');
      p.innerHTML=pawSvg;
      p.querySelector('svg').style.fill=colors[i%colors.length];
    }else if(isHeart){
      p.classList.add('heart');
      p.textContent=Math.random()<0.5?'❤️':'🐾';
    }else{
      p.style.background=colors[i%colors.length];
      p.style.borderRadius=Math.random()<0.5?'50%':'2px';
      p.style.width=(8+Math.random()*8)+'px';
      p.style.height=(8+Math.random()*8)+'px';
    }
    p.style.left=Math.random()*100+'%';
    p.style.setProperty('--fall-dur',(2+Math.random()*2)+'s');
    p.style.setProperty('--fall-delay',(Math.random()*0.8)+'s');
    p.style.setProperty('--spin',(360+Math.random()*720)+'deg');
    stage.appendChild(p);
  }
  document.body.appendChild(stage);
  setTimeout(function(){stage.remove()},5000);
}

/* shop init removed from the homepage while the shop is closed */
})();

(function(){
  function startNewsletter(){
  if(localStorage.getItem('cmcr_newsletter'))return;

  var overlay=document.getElementById('nl-overlay');

  function showPopup(){
    if(window.cmcrUiBusy&&window.cmcrUiBusy())return;
    overlay.style.display='flex';
    requestAnimationFrame(function(){requestAnimationFrame(function(){
      overlay.classList.add('show');
    })});
    if(window.cmcrLockScroll)window.cmcrLockScroll();
    else document.body.style.overflow='hidden';
  }

  function runIntro(){
    var stage=document.createElement('div');
    stage.className='nl-stage';

    var trail=document.createElement('div');
    trail.className='nl-trail';
    stage.appendChild(trail);

    var ball=document.createElement('div');
    ball.className='nl-yarn';
    stage.appendChild(ball);

    var cat=document.createElement('div');
    cat.className='nl-cat';
    cat.textContent='🐱';
    stage.appendChild(cat);

    document.body.appendChild(stage);

    requestAnimationFrame(function(){
      ball.classList.add('go');
      trail.classList.add('go');
      setTimeout(function(){cat.classList.add('go')},200);
    });

    setTimeout(function(){
      stage.remove();
      showPopup();
    },2400);
  }

  var nlStart=Date.now();
  var nlShown=false;
  function heroStillVisible(){
    var hero=document.querySelector('.hero');
    if(!hero)return window.scrollY<120;
    return hero.getBoundingClientRect().bottom>80;
  }
  function maybeShowNewsletter(){
    if(nlShown)return;
    var elapsed=Date.now()-nlStart;
    var mobile=window.matchMedia('(max-width:960px)').matches;
    var minWait=mobile?20000:15000;
    if(elapsed<minWait)return;
    if(heroStillVisible())return;
    if(window.cmcrUiBusy&&window.cmcrUiBusy())return;
    nlShown=true;
    window.removeEventListener('scroll',maybeShowNewsletter);
    runIntro();
  }
  window.addEventListener('scroll',maybeShowNewsletter,{passive:true});
  setTimeout(maybeShowNewsletter,15000);
  setTimeout(maybeShowNewsletter,20000);
  setTimeout(maybeShowNewsletter,30000);

  window.closeNewsletter=function(){
    overlay.classList.remove('show');
    setTimeout(function(){
      overlay.style.display='none';
      if(window.cmcrUnlockScroll)window.cmcrUnlockScroll();
      else document.body.style.overflow='';
    },400);
    localStorage.setItem('cmcr_newsletter','dismissed');
  };

  window.submitNewsletter=function(e){
    e.preventDefault();
    var email=document.getElementById('nl-email').value;
    var honey=(document.getElementById('nl-company')||{}).value||'';
    var age=document.getElementById('nl-age');
    if(honey)return false;
    if(age && !age.checked){
      age.reportValidity();
      return false;
    }
    var body=document.getElementById('nl-body');
    var btn=body.querySelector('.nl-submit');
    var errEl=document.getElementById('nl-error');
    if(errEl){errEl.textContent='';errEl.classList.remove('is-visible')}
    btn.textContent='Sending...';
    btn.disabled=true;

    sendToRescue({email:email,age_confirmed:'13 or older',_honey:honey}, document.getElementById('nl-form')).then(function(){
      body.innerHTML='<div class="nl-ok"><span class="nl-ok-icon">😻</span><h4>Purr-fect!</h4><p>You\'re officially part of the clowder!<br>Check your inbox for a welcome mew-sage.</p></div>';
      localStorage.setItem('cmcr_newsletter','subscribed');
      setTimeout(window.closeNewsletter,3500);
    }).catch(function(err){
      if(errEl){
        errEl.textContent=formErrorMessage(err, 'We could not subscribe you. Please try again or email catsmeowcatrescue@gmail.com.');
        errEl.classList.add('is-visible');
      }
      btn.disabled=false;
      btn.textContent='Subscribe Meow! 🐱';
    });
    return false;
  };
  }
  if('requestIdleCallback' in window) requestIdleCallback(startNewsletter, {timeout: 2500});
  else setTimeout(startNewsletter, 1200);
})();

(function(){
  var video=document.querySelector('.hero-video .hero-player');
  if(!video)return;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce)return;
  function startVideo(){
    if(video.querySelector('source'))return;
    var mobile=window.matchMedia('(max-width:960px)').matches;
    var source=document.createElement('source');
    source.src=mobile?'catsmeow-hero-mobile.mp4':'catsmeow-hero-video.mp4';
    source.type='video/mp4';
    video.appendChild(source);
    video.preload='metadata';
    video.load();
    var play=video.play();
    if(play&&play.catch)play.catch(function(){});
  }
  var started=false;
  function go(){
    if(started)return;
    started=true;
    startVideo();
  }
  ['pointerdown','keydown','touchstart','scroll'].forEach(function(evt){
    window.addEventListener(evt, go, {once:true, passive:true});
  });
  function armFallback(){
    setTimeout(go, 8000);
  }
  if(document.readyState==='complete') armFallback();
  else window.addEventListener('load', armFallback, {once:true});
})();
