// Feedback page. ENDPOINT is the address of the small storage service (see _feedback-service). While it is empty,
// "Send" opens a ready-written message on GitHub instead, which the visitor posts there.
const ENDPOINT='';
const $=s=>document.querySelector(s),form=$('#form');
$('#how').textContent=ENDPOINT?'Your answers go only to the person who makes this site.':'This opens GitHub, where a grown-up with a free account can post it. Posts there are public.';
$('#send span').textContent=ENDPOINT?'Send':'Continue on GitHub';
const words=(f,n)=>f.getAll(n),label=v=>form.querySelector(`[value="${v}"]`).closest('label').textContent.trim();
form.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(form),b=$('#send'),err=$('#err');err.textContent='';
  const d={rating:f.get('rating')||'',liked:words(f,'liked'),wish:words(f,'wish'),note:(f.get('note')||'').trim(),website:f.get('website')||''};
  if(!d.rating&&!d.liked.length&&!d.wish.length&&!d.note){err.textContent='Tap at least one answer first.';form.querySelector('input').focus();return}
  if(!ENDPOINT){const t=['Rating: '+(d.rating?label(d.rating):'no answer'),'Liked best: '+(d.liked.map(label).join(', ')||'no answer'),'Add next: '+(d.wish.map(label).join(', ')||'no answer'),d.note?'\nNote: '+d.note:''].join('\n');
    location.href='https://github.com/Satwik1590/hangar360/issues/new?title='+encodeURIComponent('Feedback')+'&body='+encodeURIComponent(t);return}
  b.disabled=true;b.querySelector('span').textContent='Sending…';
  try{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000),r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d),signal:c.signal,credentials:'omit',referrerPolicy:'origin'});clearTimeout(t);if(!r.ok)throw new Error(r.status);
    $('#fb').innerHTML='<div class="fb-done"><img alt="" src="thumbs/0.webp?v=8" width="720" height="440"><h1 id="fbH" tabindex="-1">Thank you, pilot!</h1><p>Your answers have landed safely.</p><a class="btn btn-primary btn-lg" href="index.html#home">Back to the hangar</a></div>';$('#fbH').focus();scrollTo(0,0)}
  catch(x){err.textContent='That didn’t send. Your answers are still here, so please try again in a moment.';b.disabled=false;b.querySelector('span').textContent='Send'}});
