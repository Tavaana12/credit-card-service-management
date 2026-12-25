(() => {
 let accessToken = null;
 const $ = id => document.getElementById(id);
 const savedApi = localStorage.getItem('creditServiceApiBase');
 $('apiBase').value = savedApi || (location.protocol === 'http:' || location.protocol === 'https:' ? location.protocol + '//' + location.hostname + ':4000/api' : 'http://localhost:4000/api');
 const api = () => $('apiBase').value.trim().replace(/\/+$/, '');
 const showMessage = (id, message, ok=false) => { const el=$(id); el.className=ok?'success':'error'; el.textContent=message; };
 async function request(path, options={}) {
  const response = await fetch(api()+path, { ...options, headers: { 'Content-Type':'application/json', ...(accessToken?{Authorization:'Bearer '+accessToken}:{}), ...(options.headers||{}) } });
  const data = await response.json().catch(()=>({message:'پاسخ سرور قابل خواندن نیست'}));
  if (!response.ok) throw new Error(Array.isArray(data.message)?data.message.join('، '):(data.message||'درخواست ناموفق بود'));
  return data;
 }
 $('loginForm').addEventListener('submit', async event => {
  event.preventDefault(); $('loginButton').disabled=true; $('loginMessage').textContent='';
  try {
   localStorage.setItem('creditServiceApiBase',api());
   const result=await request('/auth/login',{method:'POST',body:JSON.stringify({username:$('username').value,password:$('password').value})});
   accessToken=result.accessToken;
   $('authScreen').classList.add('hidden'); $('appScreen').classList.remove('hidden');
   $('welcome').textContent='خوش آمدید، '+(result.user.fullName||result.user.username);
   $('roleLabel').textContent='سطح دسترسی: '+({super_admin:'مدیر کل',operator:'اپراتور',viewer:'فقط مشاهده'}[result.user.role]||result.user.role);
   $('headerStatus').textContent='حساب فعال';
  } catch(error) { showMessage('loginMessage',error.message); }
  finally { $('loginButton').disabled=false; }
 });
 $('showRecovery').addEventListener('click',()=>{ $('loginPanel').classList.add('hidden'); $('recoveryPanel').classList.remove('hidden'); $('authTitle').textContent='بازیابی رمز عبور'; });
 $('backToLogin').addEventListener('click',()=>{ $('recoveryPanel').classList.add('hidden'); $('loginPanel').classList.remove('hidden'); $('authTitle').textContent='ورود به سیستم'; });
 $('recoveryForm').addEventListener('submit',async event=>{
  event.preventDefault(); $('recoveryButton').disabled=true; $('recoveryMessage').textContent='';
  try {
   await request('/auth/recover-password',{method:'POST',body:JSON.stringify({username:$('recoveryUsername').value,recoveryCode:$('recoveryCode').value,newPassword:$('newPassword').value})});
   showMessage('recoveryMessage','رمز عبور تغییر کرد. اکنون با رمز جدید وارد شوید.',true);
   $('recoveryForm').reset();
  } catch(error) { showMessage('recoveryMessage',error.message); }
  finally { $('recoveryButton').disabled=false; }
 });
 $('logoutButton').addEventListener('click',()=>{ accessToken=null; $('appScreen').classList.add('hidden'); $('authScreen').classList.remove('hidden'); $('password').value=''; $('headerStatus').textContent='خروج از حساب'; });
 document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-tab]').forEach(item=>item.classList.toggle('active',item===button));
  document.querySelectorAll('.panel').forEach(panel=>panel.classList.toggle('active',panel.id===button.dataset.tab));
 }));
})();
