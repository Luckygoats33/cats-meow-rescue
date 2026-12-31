/* FormSubmit destinations. FORM_TEST_MODE sends every form to the test inbox.
   Set FORM_TEST_MODE to false to restore real routing:
   Adoption Inquiry -> cmcr.applications@gmail.com
   everything else, including both newsletter forms -> catsmeowcatrescue@gmail.com */
var FORM_TEST_MODE=false;
var FORMSUBMIT_TEST_URL='https://formsubmit.co/ajax/will@supportwellnessglobal.com';
var FORMSUBMIT_URL='https://formsubmit.co/ajax/catsmeowcatrescue@gmail.com';
var FORMSUBMIT_APPLICATIONS_URL='https://formsubmit.co/ajax/cmcr.applications@gmail.com';
function formSubmitDestination(realUrl){
  return FORM_TEST_MODE?FORMSUBMIT_TEST_URL:(realUrl||FORMSUBMIT_URL);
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
        if(location.hash === '#cats' || catsNearViewport()) loadPetfinder();
      }
      maybeLoad();
      window.addEventListener('hashchange', maybeLoad);
      window.addEventListener('load', maybeLoad);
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
      render();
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
function sendToRescue(payload, url){
  return fetch(formSubmitDestination(url),{
    method:'POST',
    headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify(payload)
  }).then(function(r){
    return r.text().then(function(text){
      var data={};
      try{data=JSON.parse(text)}catch(err){data={message:text}}
      if(!r.ok || data.success===false || data.success==='false'){
        throw new Error(data.message||('Send failed ('+r.status+')'));
      }
      return data;
    });
  });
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
    _replyto:fieldVal('f-email'),
    _subject:'Adoption Application — '+fieldVal('f-name')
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
  btn.disabled=true;
  var prev=btn.textContent;
  btn.textContent='Sending...';
  sendToRescue(payload).then(function(){
    goToAdoptStep(4);
    launchConfetti();
  }).catch(function(){
    showFormError('adopt-error','We could not send your application. Please try again or email catsmeowcatrescue@gmail.com.');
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
    _replyto:fieldVal('c-email'),
    _subject:fieldVal('c-subject'),
    _honey:fieldVal('c-company')
  };
  if(payload._honey){return}
  btn.disabled=true;
  var prev=btn.textContent;
  btn.textContent='Sending...';
  var destination=payload.subject==='Adoption Inquiry'?FORMSUBMIT_APPLICATIONS_URL:FORMSUBMIT_URL;
  sendToRescue(payload, destination).then(function(){
    form.hidden=true;
    var ok=document.getElementById('contact-success');
    if(ok)ok.hidden=false;
  }).catch(function(){
    showFormError('contact-error','We could not send your message. Please try again or email catsmeowcatrescue@gmail.com.');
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
    sendToRescue({email:email,age_confirmed:'13 or older',_honey:honey,_subject:'New Newsletter Subscriber - Cat\'s Meow Website!'}).then(function(){
      btn.textContent='Subscribed!';
    }).catch(function(){
      showFormError('page-nl-error','We could not subscribe you. Please try again or email catsmeowcatrescue@gmail.com.');
      btn.disabled=false;
      btn.textContent=prev;
    });
  });
}

/* ── Mobile Nav ── */


/* ── Header scroll ── */
window.addEventListener('scroll',function(){
  document.getElementById('site-header').classList.toggle('scrolled',window.scrollY>30);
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
document.querySelectorAll('a[href^="#"]').forEach(function(a){a.addEventListener('click',function(e){
  var id=this.getAttribute('href');if(id==='#')return;
  var t=document.querySelector(id);if(t){e.preventDefault();if(history.pushState)history.pushState(null,'',id);var off=document.getElementById('site-header').offsetHeight+12;window.scrollTo({top:t.getBoundingClientRect().top+window.pageYOffset-off,behavior:'smooth'})}
})});

/* ── Donate Modal ── */
var donateModal=document.getElementById('donate-modal');
function openDonate(e){if(e)e.preventDefault();donateModal.classList.add('is-open');document.body.style.overflow='hidden'}
function closeDonate(){donateModal.classList.remove('is-open');document.body.style.overflow=''}
document.getElementById('donate-close').addEventListener('click',closeDonate);
donateModal.addEventListener('click',function(e){if(e.target===donateModal)closeDonate()});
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
  if(localStorage.getItem('cmcr_newsletter'))return;

  var overlay=document.getElementById('nl-overlay');

  function showPopup(){
    overlay.style.display='flex';
    requestAnimationFrame(function(){requestAnimationFrame(function(){
      overlay.classList.add('show');
    })});
    document.body.style.overflow='hidden';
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
      document.body.style.overflow='';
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
    btn.textContent='Sending...';
    btn.disabled=true;

    fetch(formSubmitDestination(FORMSUBMIT_URL),{
      method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify({email:email,age_confirmed:'13 or older',_honey:honey,_subject:'New Newsletter Subscriber - Cat\'s Meow Website!'})
    }).then(function(r){return r.json()}).then(function(){
      body.innerHTML='<div class="nl-ok"><span class="nl-ok-icon">😻</span><h4>Purr-fect!</h4><p>You\'re officially part of the clowder!<br>Check your inbox for a welcome mew-sage.</p></div>';
      localStorage.setItem('cmcr_newsletter','subscribed');
      setTimeout(window.closeNewsletter,3500);
    }).catch(function(){
      window.location.href='mailto:catsmeowcatrescue@gmail.com?subject=Newsletter+Signup&body=Please+add+me+to+your+newsletter!+Email:+'+encodeURIComponent(email);
      localStorage.setItem('cmcr_newsletter','subscribed');
    });
    return false;
  };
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
  var poster=document.querySelector('.hero-video .hero-poster');
  function startAfterPoster(){
    requestAnimationFrame(function(){
      requestAnimationFrame(startVideo);
    });
  }
  if(poster && !poster.complete){
    poster.addEventListener('load', startAfterPoster, {once:true});
    poster.addEventListener('error', startAfterPoster, {once:true});
  }else{
    startAfterPoster();
  }
})();
