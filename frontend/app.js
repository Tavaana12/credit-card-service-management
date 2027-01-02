(() => {
 let accessToken = null;
 let currentRole = null;
 let selectedCustomer = null;
 let latestReport = null;
 const operationTypeLabels={outgoing:'ارسالی',incoming:'دریافتی'};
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
   currentRole=result.user.role;
   $('authScreen').classList.add('hidden'); $('appScreen').classList.remove('hidden');
   $('welcome').textContent='خوش آمدید، '+(result.user.fullName||result.user.username);
   $('roleLabel').textContent='سطح دسترسی: '+({super_admin:'مدیر کل',operator:'اپراتور',viewer:'فقط مشاهده'}[result.user.role]||result.user.role);
   $('customerCreateSection').classList.toggle('hidden',result.user.role==='viewer');
   $('externalIdCreateSection').classList.toggle('hidden',result.user.role==='viewer');
   $('transactionCreateSection').classList.toggle('hidden',result.user.role==='viewer');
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
 $('logoutButton').addEventListener('click',()=>{ accessToken=null; currentRole=null; selectedCustomer=null; $('externalIdsPanel').classList.add('hidden'); $('appScreen').classList.add('hidden'); $('authScreen').classList.remove('hidden'); $('password').value=''; $('headerStatus').textContent='خروج از حساب'; });

 async function loadCustomers(search='') {
  $('customerListMessage').textContent='در حال دریافت اطلاعات...';
  try {
   const query=search ? '?search='+encodeURIComponent(search) : '';
   const rows=await request('/customers'+query);
   const body=$('customerRows'); body.replaceChildren();
   rows.forEach(customer=>{
    const tr=document.createElement('tr');
    [customer.full_name,customer.phone||'ـ',customer.address||'ـ',Number(customer.opening_balance||0).toLocaleString('en-US')+' AFN',Number(customer.current_balance||customer.opening_balance||0).toLocaleString('en-US')+' AFN',customer.is_active?'فعال':'غیرفعال'].forEach(value=>{
     const td=document.createElement('td'); td.textContent=String(value); tr.appendChild(td);
    });
    const actionCell=document.createElement('td');
    const selectButton=document.createElement('button'); selectButton.type='button'; selectButton.className='secondary'; selectButton.textContent='شناسه‌ها';
    selectButton.addEventListener('click',()=>openExternalIds(customer));
    const statementButton=document.createElement('button'); statementButton.type='button'; statementButton.textContent='گردش حساب';
    statementButton.addEventListener('click',()=>loadCustomerStatement(customer));
    actionCell.append(selectButton,statementButton); tr.appendChild(actionCell);
    body.appendChild(tr);
   });
   $('customerListMessage').textContent=rows.length ? rows.length+' مشتری نمایش داده شد.' : 'مشتری‌ای پیدا نشد.';
  } catch(error) { $('customerListMessage').textContent=error.message; }
 }
 async function loadCustomerStatement(customer) {
  const panel=$('customerStatementPanel');
  panel.classList.remove('hidden');
  $('customerStatementTitle').textContent='گردش حساب: '+customer.full_name;
  $('customerStatementMessage').textContent='در حال دریافت گردش حساب...';
  $('customerStatementRows').replaceChildren();
  panel.scrollIntoView({behavior:'smooth',block:'nearest'});
  try {
   const statement=await request('/customers/'+encodeURIComponent(customer.id)+'/statement');
   const body=$('customerStatementRows'); body.replaceChildren();
   statement.transactions.forEach(item=>{
    const tr=document.createElement('tr');
    const values=[
     new Date(item.transaction_date).toLocaleDateString('fa-IR'),
     operationTypeLabels[item.transaction_type]||item.transaction_type,
     Number(item.amount).toLocaleString('en-US')+' AFN',
     Number(item.previous_balance).toLocaleString('en-US')+' AFN',
     Number(item.current_balance).toLocaleString('en-US')+' AFN',
     item.external_reference||'ـ',
     item.description||'ـ'
    ];
    values.forEach(value=>{const td=document.createElement('td');td.textContent=String(value);tr.appendChild(td);});
    body.appendChild(tr);
   });
   $('statementOpeningBalance').textContent=Number(statement.customer.opening_balance||0).toLocaleString('en-US')+' AFN';
   const last=statement.transactions[statement.transactions.length-1];
   $('statementCurrentBalance').textContent=Number(last?last.current_balance:statement.customer.opening_balance||0).toLocaleString('en-US')+' AFN';
   $('customerStatementMessage').textContent=statement.transactions.length
    ? 'تعداد تراکنش‌های قطعی: '+statement.transactions.length+' · فقط عملیات تأییدشده نمایش داده می‌شود.'
    : 'هنوز تراکنش قطعی برای این مشتری ثبت نشده است.';
  } catch(error) { $('customerStatementMessage').textContent=error.message; }
 }
 $('closeCustomerStatement').addEventListener('click',()=>{$('customerStatementPanel').classList.add('hidden');});
 const providerLabels={afghan_pay:'افغان‌پی',active:'اکتیو',zood_pay:'زودپی',other:'متفرقه'};
 async function openExternalIds(customer) {
  selectedCustomer=customer;
  $('externalIdsPanel').classList.remove('hidden');
  $('externalIdsTitle').textContent='شناسه‌های خدماتی: '+customer.full_name;
  $('externalIdForm').reset();
  $('externalIdFormMessage').textContent='';
  await loadExternalIds();
  $('externalIdsPanel').scrollIntoView({behavior:'smooth',block:'nearest'});
 }
 async function loadExternalIds() {
  if(!selectedCustomer) return;
  $('externalIdListMessage').textContent='در حال دریافت شناسه‌ها...';
  try {
   const ids=await request('/customers/'+encodeURIComponent(selectedCustomer.id)+'/external-ids');
   const body=$('externalIdRows'); body.replaceChildren();
   ids.forEach(item=>{
    const tr=document.createElement('tr');
    const company=document.createElement('td'); company.textContent=providerLabels[item.provider_code]||item.provider_code;
    const value=document.createElement('td'); value.textContent=item.external_id;
    const actions=document.createElement('td');
    if(currentRole!=='viewer') {
     const deactivate=document.createElement('button'); deactivate.type='button'; deactivate.className='danger'; deactivate.textContent='غیرفعال‌سازی';
     deactivate.addEventListener('click',async()=>{
      if(!window.confirm('این شناسه غیرفعال شود؟')) return;
      deactivate.disabled=true;
      try {
       await request('/customers/'+encodeURIComponent(selectedCustomer.id)+'/external-ids/'+encodeURIComponent(item.id),{method:'DELETE'});
       await loadExternalIds();
      } catch(error) { $('externalIdListMessage').textContent=error.message; deactivate.disabled=false; }
     });
     actions.appendChild(deactivate);
    } else { actions.textContent='فقط مشاهده'; }
    tr.append(company,value,actions); body.appendChild(tr);
   });
   $('externalIdListMessage').textContent=ids.length?'تعداد شناسه‌های فعال: '+ids.length:'برای این مشتری شناسه فعالی ثبت نشده است.';
  } catch(error) { $('externalIdListMessage').textContent=error.message; }
 }
 $('externalIdForm').addEventListener('submit',async event=>{
  event.preventDefault();
  if(!selectedCustomer) return;
  $('saveExternalId').disabled=true; $('externalIdFormMessage').textContent='';
  try {
   await request('/customers/'+encodeURIComponent(selectedCustomer.id)+'/external-ids',{method:'POST',body:JSON.stringify({providerCode:$('externalProvider').value,externalId:$('externalIdValue').value.trim()})});
   showMessage('externalIdFormMessage','شناسه خدماتی ثبت شد.',true);
   $('externalIdForm').reset();
   await loadExternalIds();
  } catch(error) { showMessage('externalIdFormMessage',error.message); }
  finally { $('saveExternalId').disabled=false; }
 });
 $('closeExternalIds').addEventListener('click',()=>{ $('externalIdsPanel').classList.add('hidden'); selectedCustomer=null; });
 let customerSearchTimer;
 $('customerSearch').addEventListener('input',()=>{
  clearTimeout(customerSearchTimer);
  customerSearchTimer=setTimeout(()=>loadCustomers($('customerSearch').value.trim()),250);
 });
 $('refreshCustomers').addEventListener('click',()=>loadCustomers($('customerSearch').value.trim()));
 $('customerForm').addEventListener('submit',async event=>{
  event.preventDefault(); $('saveCustomer').disabled=true; $('customerFormMessage').textContent='';
  try {
   const created=await request('/customers',{method:'POST',body:JSON.stringify({fullName:$('customerName').value,phone:$('customerPhone').value,address:$('customerAddress').value,openingBalance:$('customerOpeningBalance').value||'0',notes:$('customerNotes').value})});
   const ids=[['afghan_pay',$('customerAfghanPay').value],['active',$('customerActive').value],['zood_pay',$('customerZoodPay').value]].filter(item=>item[1].trim());
   const failures=[];
   for(const [providerCode,externalId] of ids){try{await request('/customers/'+encodeURIComponent(created.id)+'/external-ids',{method:'POST',body:JSON.stringify({providerCode,externalId:externalId.trim()})});}catch(error){failures.push(providerCode+': '+error.message);}}
   $('customerForm').reset();
   await loadCustomers($('customerSearch').value.trim());
   if(failures.length) showMessage('customerFormMessage','مشتری ثبت شد؛ اما بعضی شناسه‌ها ثبت نشدند: '+failures.join(' | '));
   else showMessage('customerFormMessage','مشتری «'+created.full_name+'» و شناسه‌های واردشده ثبت شدند.',true);
  } catch(error) { showMessage('customerFormMessage',error.message); }
  finally { $('saveCustomer').disabled=false; }
 });

 async function loadTransactionOptions() {
  try {
   const [customers,companies]=await Promise.all([request('/customers'),request('/transactions/counterparties')]);
   const customerSelect=$('transactionCustomer'); customerSelect.replaceChildren();
   const customerPlaceholder=document.createElement('option'); customerPlaceholder.value=''; customerPlaceholder.textContent='انتخاب مشتری'; customerSelect.appendChild(customerPlaceholder);
   customers.forEach(customer=>{
    const option=document.createElement('option'); option.value=customer.id; option.textContent=customer.full_name+(customer.phone?' · '+customer.phone:''); customerSelect.appendChild(option);
   });
   const companySelect=$('transactionCounterparty'); companySelect.replaceChildren();
   const none=document.createElement('option'); none.value=''; none.textContent='بدون انتخاب'; companySelect.appendChild(none);
   companies.forEach(company=>{ const option=document.createElement('option'); option.value=company.id; option.textContent=company.name; companySelect.appendChild(option); });
  } catch(error) { showMessage('transactionFormMessage',error.message); }
 }
 async function loadDrafts() {
  $('draftListMessage').textContent='در حال دریافت پیش‌نویس‌ها...';
  try {
   const drafts=await request('/transactions/drafts');
   const body=$('draftRows'); body.replaceChildren();
   drafts.forEach(item=>{
    const tr=document.createElement('tr');
    const date=new Date(item.transaction_date).toLocaleDateString('fa-IR');
    [date,operationTypeLabels[item.transaction_type]||item.transaction_type,item.customer_name||'ـ',item.counterparty_name||'ـ',Number(item.amount).toLocaleString('en-US')+' AFN',item.status==='draft'?'در انتظار تأیید':item.status].forEach(value=>{
     const td=document.createElement('td'); td.textContent=String(value); tr.appendChild(td);
    });
    const actionCell=document.createElement('td');
    if(currentRole==='super_admin' && item.status==='draft') {
     const approve=document.createElement('button'); approve.type='button'; approve.textContent='تأیید و قطعی‌سازی';
     approve.addEventListener('click',async()=>{
      if(!window.confirm('آیا از تأیید قطعی این عملیات اطمینان دارید؟ پس از تأیید، در بیلانس مشتری محاسبه می‌شود.')) return;
      approve.disabled=true;
      try {
       await request('/transactions/drafts/'+encodeURIComponent(item.id)+'/approve',{method:'POST'});
       showMessage('transactionFormMessage','عملیات تأیید و قطعی شد؛ بیلانس مشتری به‌روزرسانی می‌شود.',true);
       await loadDrafts();
       await loadCustomers($('customerSearch').value.trim());
      } catch(error) {
       $('draftListMessage').textContent=error.message;
       approve.disabled=false;
      }
     });
     actionCell.appendChild(approve);
    } else actionCell.textContent=currentRole==='super_admin'?'ـ':'نیازمند تأیید مدیر';
    tr.appendChild(actionCell);
    body.appendChild(tr);
   });
   $('draftListMessage').textContent=drafts.length?'تعداد پیش‌نویس‌ها: '+drafts.length:'هنوز پیش‌نویسی ثبت نشده است.';
  } catch(error) { $('draftListMessage').textContent=error.message; }
 }

 function localDateValue(date=new Date()) {
  const year=date.getFullYear();
  const month=String(date.getMonth()+1).padStart(2,'0');
  const day=String(date.getDate()).padStart(2,'0');
  return year+'-'+month+'-'+day;
 }
 const money=value=>Number(value||0).toLocaleString('en-US',{maximumFractionDigits:4})+' AFN';
 async function loadReports() {
  const from=$('reportFrom').value, to=$('reportTo').value;
  if(!from||!to) { $('reportMessage').textContent='تاریخ شروع و پایان را انتخاب کنید.'; return; }
  if(from>to) { $('reportMessage').textContent='تاریخ شروع نباید بعد از تاریخ پایان باشد.'; return; }
  $('loadReports').disabled=true;
  $('reportMessage').textContent='در حال محاسبه گزارش از دیتابیس...';
  try {
   const report=await request('/reports/summary?from='+encodeURIComponent(from)+'&to='+encodeURIComponent(to));
   latestReport=report;
   $('reportOutgoing').textContent=money(report.totals.outgoing);
   $('reportIncoming').textContent=money(report.totals.incoming);
   $('reportReceivable').textContent=money(report.totals.receivable);
   $('dashboardOutgoing').textContent=money(report.totals.outgoing);
   $('dashboardIncoming').textContent=money(report.totals.incoming);
   $('dashboardReceivable').textContent=money(report.totals.receivable);
   const body=$('reportRows'); body.replaceChildren();
   report.daily.forEach(item=>{
    const tr=document.createElement('tr');
    [new Date(item.report_date+'T00:00:00').toLocaleDateString('fa-IR'),money(item.outgoing_total),money(item.incoming_total)].forEach(value=>{
     const td=document.createElement('td');td.textContent=value;tr.appendChild(td);
    });
    body.appendChild(tr);
   });
   $('reportMessage').textContent='گزارش '+from+' تا '+to+' بارگذاری شد. روزهای بدون تراکنش در جدول نمایش داده نمی‌شوند.';
   $('exportReports').disabled=false;
  } catch(error) {
   latestReport=null;
   $('reportMessage').textContent=error.message;
   $('exportReports').disabled=true;
  } finally { $('loadReports').disabled=false; }
 }
 function exportReportsCsv() {
  if(!latestReport) return;
  const rows=[
   ['گزارش مالی خدمات کردیت کارت'],
   ['از تاریخ',latestReport.from,'تا تاریخ',latestReport.to],
   ['مجموع ارسالی',latestReport.totals.outgoing,'AFN'],
   ['مجموع دریافتی',latestReport.totals.incoming,'AFN'],
   ['مجموع طلبات فعلی مشتریان فعال',latestReport.totals.receivable,'AFN'],
   [],
   ['تاریخ','مجموع ارسالی (AFN)','مجموع دریافتی (AFN)'],
   ...latestReport.daily.map(item=>[item.report_date,item.outgoing_total,item.incoming_total])
  ];
  const csv='\\uFEFF'+rows.map(row=>row.map(value=>{
   const text=String(value??'');
   return '"'+text.replace(/"/g,'""')+'"';
  }).join(',')).join('\\r\\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download='credit-service-report-'+latestReport.from+'-'+latestReport.to+'.csv';
  document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
 }
 $('loadReports').addEventListener('click',loadReports);
 $('refreshReports').addEventListener('click',loadReports);
 $('exportReports').addEventListener('click',exportReportsCsv);
 const today=localDateValue();
 $('reportFrom').value=today;
 $('reportTo').value=today;
\n $('transactionForm').addEventListener('submit',async event=>{
  event.preventDefault();
  $('saveTransaction').disabled=true; $('transactionFormMessage').textContent='';
  try {
   const amount=$('transactionAmount').value.trim();
   if(!/^(?=.*[1-9])\d{1,16}(\.\d{1,4})?$/.test(amount)) throw new Error('مبلغ باید عدد مثبت و حداکثر با چهار رقم اعشار باشد.');
   const customerId=$('transactionCustomer').value;
   if(!customerId) throw new Error('یک مشتری انتخاب کنید.');
   await request('/transactions/drafts',{method:'POST',body:JSON.stringify({
    transactionType:$('transactionType').value,customerId,
    counterpartyId:$('transactionCounterparty').value||undefined,
    amount,transactionDate:$('transactionDate').value,
    externalReference:$('transactionReference').value,
    description:$('transactionDescription').value
   })});
   showMessage('transactionFormMessage','پیش‌نویس عملیات ثبت شد. بیلانس و دفترکل تغییری نکرده است.',true);
   $('transactionForm').reset();
   $('transactionDate').value=localDateValue();
   await loadDrafts();
  } catch(error) { showMessage('transactionFormMessage',error.message); }
  finally { $('saveTransaction').disabled=false; }
 });
 $('refreshDrafts').addEventListener('click',loadDrafts);
 $('transactionDate').value=new Date().toISOString().slice(0,10);
 document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-tab]').forEach(item=>item.classList.toggle('active',item===button));
  document.querySelectorAll('.panel').forEach(panel=>panel.classList.toggle('active',panel.id===button.dataset.tab));
  if(button.dataset.tab==='customers') loadCustomers($('customerSearch').value.trim());
  if(button.dataset.tab==='operations') { loadTransactionOptions(); loadDrafts(); }\n  if(button.dataset.tab==='reports') loadReports();
 }));
})();
