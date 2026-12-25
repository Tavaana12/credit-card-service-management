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
   $('roleLabel').textContent='سطح دسترسی: '+({super_admin:'مدیر کل',operator:'اپراتور',viewer:'فقط مشاهده'}[result.user.role]||result.user.role);\n   $('customerCreateSection').classList.toggle('hidden',result.user.role==='viewer');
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

 async function loadCustomers(search='') {
  $('customerListMessage').textContent='در حال دریافت اطلاعات...';
  try {
   const query=search ? '?search='+encodeURIComponent(search) : '';
   const rows=await request('/customers'+query);
   const body=$('customerRows'); body.replaceChildren();
   rows.forEach(customer=>{
    const tr=document.createElement('tr');
    [customer.full_name,customer.phone||'ـ',customer.notes||'ـ',customer.is_active?'فعال':'غیرفعال'].forEach(value=>{
     const td=document.createElement('td'); td.textContent=String(value); tr.appendChild(td);
    });
    body.appendChild(tr);
   });
   $('customerListMessage').textContent=rows.length ? rows.length+' مشتری نمایش داده شد.' : 'مشتری‌ای پیدا نشد.';
  } catch(error) { $('customerListMessage').textContent=error.message; }
 }
 let customerSearchTimer;
 $('customerSearch').addEventListener('input',()=>{
  clearTimeout(customerSearchTimer);
  customerSearchTimer=setTimeout(()=>loadCustomers($('customerSearch').value.trim()),250);
 });
 $('refreshCustomers').addEventListener('click',()=>loadCustomers($('customerSearch').value.trim()));
 $('customerForm').addEventListener('submit',async event=>{
  event.preventDefault(); $('saveCustomer').disabled=true; $('customerFormMessage').textContent='';
  try {
   const created=await request('/customers',{method:'POST',body:JSON.stringify({fullName:$('customerName').value,phone:$('customerPhone').value,notes:$('customerNotes').value})});
   showMessage('customerFormMessage','مشتری «'+created.full_name+'» ثبت شد.',true);
   $('customerForm').reset(); await loadCustomers($('customerSearch').value.trim());
  } catch(error) { showMessage('customerFormMessage',error.message); }
  finally { $('saveCustomer').disabled=false; }
 });
\n document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-tab]').forEach(item=>item.classList.toggle('active',item===button));
  document.querySelectorAll('.panel').forEach(panel=>panel.classList.toggle('active',panel.id===button.dataset.tab));\n  if(button.dataset.tab==='customers') loadCustomers($('customerSearch').value.trim());
 }));
})();
