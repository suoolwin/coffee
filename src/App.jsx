import React, { useEffect, useMemo, useState } from 'react'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth'
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import { auth, db, firebaseReady } from './firebase'
import { Coffee, Plus, TrendingUp, Wallet, Receipt, LogOut, Trash2, CalendarDays, X } from 'lucide-react'

const starter = [
  ['Espresso',2500,700],['Americano',3500,900],['Latte',5000,1800],['Cappuccino',5000,1700],
  ['Caramel Macchiato',6000,2200],['Matcha Latte',6000,2600],['Signature Coffee',6000,2400],['Other / Bakery',0,0]
]
const money = n => `${Math.round(Number(n)||0).toLocaleString('en-US')} Ks`
const today = () => new Date().toLocaleDateString('en-CA')
const monthNow = () => today().slice(0,7)

export default function App(){
  const [user,setUser]=useState(null), [authReady,setAuthReady]=useState(false)
  const [email,setEmail]=useState(''), [password,setPassword]=useState(''), [register,setRegister]=useState(false), [authError,setAuthError]=useState('')
  const [sales,setSales]=useState([]), [expenses,setExpenses]=useState([]), [menu,setMenu]=useState(starter)
  const [month,setMonth]=useState(monthNow()), [tab,setTab]=useState('overview'), [busy,setBusy]=useState(false)
  const [saleDate,setSaleDate]=useState(today()), [saleMenu,setSaleMenu]=useState('Americano'), [qty,setQty]=useState(1), [salePrice,setSalePrice]=useState(3500), [saleCost,setSaleCost]=useState(900), [payment,setPayment]=useState('Cash')
  const [temperature,setTemperature]=useState('Hot')
  const [expenseDate,setExpenseDate]=useState(today()), [expenseName,setExpenseName]=useState(''), [expenseAmount,setExpenseAmount]=useState(''), [expenseNote,setExpenseNote]=useState('')
  const [newName,setNewName]=useState(''), [newPrice,setNewPrice]=useState(''), [newCost,setNewCost]=useState('')
  const [message,setMessage]=useState('')

  useEffect(()=>onAuthStateChanged(auth,u=>{setUser(u);setAuthReady(true)}),[])
  useEffect(()=>{
    if(!user)return
    const root=`users/${user.uid}`
    const unsub1=onSnapshot(query(collection(db,`${root}/sales`),orderBy('date','desc')) ,s=>setSales(s.docs.map(d=>({id:d.id,...d.data()}))))
    const unsub2=onSnapshot(query(collection(db,`${root}/expenses`),orderBy('date','desc')),s=>setExpenses(s.docs.map(d=>({id:d.id,...d.data()}))))
    const unsub3=onSnapshot(collection(db,`${root}/menu`),s=>{if(!s.empty)setMenu(s.docs.map(d=>({id:d.id,...d.data()})).map(x=>[x.name,x.price,x.cost,x.id]))})
    return ()=>{unsub1();unsub2();unsub3()}
  },[user])
  const filteredSales=sales.filter(x=>(x.date||'').startsWith(month))
  const filteredExpenses=expenses.filter(x=>(x.date||'').startsWith(month))
  const totalSales=filteredSales.reduce((a,x)=>a+Number(x.total||0),0)
  const totalCost=filteredSales.reduce((a,x)=>a+Number(x.costTotal||0),0)
  const totalExpenses=filteredExpenses.reduce((a,x)=>a+Number(x.amount||0),0)
  const gross=totalSales-totalCost, net=gross-totalExpenses
  const sold=filteredSales.reduce((a,x)=>a+Number(x.qty||0),0)
  const cash=filteredSales.filter(x=>x.payment==='Cash').reduce((a,x)=>a+Number(x.total||0),0)
  const kpay=filteredSales.filter(x=>x.payment==='KPay').reduce((a,x)=>a+Number(x.total||0),0)
  const days=useMemo(()=>[...new Set([...filteredSales.map(x=>x.date),...filteredExpenses.map(x=>x.date)])].sort().reverse(),[filteredSales,filteredExpenses])
  const pickMenu=name=>{setSaleMenu(name);const m=menu.find(x=>x[0]===name);setSalePrice(m?.[1]||0);setSaleCost(m?.[2]||0)}
  async function authSubmit(e){e.preventDefault();setAuthError('');try{register?await createUserWithEmailAndPassword(auth,email,password):await signInWithEmailAndPassword(auth,email,password)}catch(err){setAuthError(err.message)}}
  async function addSale(e){e.preventDefault();if((!saleDate||qty<1))return;setBusy(true);try{await addDoc(collection(db,`users/${user.uid}/sales`),{date:saleDate,item:saleMenu,temperature,qty:Number(qty),price:Number(salePrice),unitCost:Number(saleCost),total:Number(qty)*Number(salePrice),costTotal:Number(qty)*Number(saleCost),payment,createdAt:serverTimestamp()});setQty(1);setMessage('Sale saved')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
  async function addExpense(e){e.preventDefault();if(!expenseName||Number(expenseAmount)<=0)return;await addDoc(collection(db,`users/${user.uid}/expenses`),{date:expenseDate,name:expenseName,amount:Number(expenseAmount),note:expenseNote,createdAt:serverTimestamp()});setExpenseName('');setExpenseAmount('');setExpenseNote('');setMessage('Expense saved')}
  async function saveMenu(e){e.preventDefault();if(!newName||Number(newPrice)<0)return;await addDoc(collection(db,`users/${user.uid}/menu`),{name:newName,price:Number(newPrice),cost:Number(newCost)||0});setNewName('');setNewPrice('');setNewCost('');setMessage('Menu saved')}
  async function removeItem(type,id){if(confirm('Delete this record?'))await deleteDoc(doc(db,`users/${user.uid}/${type}/${id}`))}
  if(!firebaseReady)return <Setup/>
  if(!authReady)return <div className="center">Loading…</div>
  if(!user)return <main className="auth-wrap"><section className="auth-card"><div className="brand-icon"><Coffee/></div><p className="eyebrow">PRETTY BAKE</p><h1>Coffee Account</h1><p className="muted">Daily sales, expenses & monthly profit.</p><form onSubmit={authSubmit} className="stack"><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" minLength="6" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>{authError&&<p className="error">{authError}</p>}<button className="primary">{register?'Create account':'Sign in'}</button></form><button className="link" onClick={()=>setRegister(!register)}>{register?'Already have an account? Sign in':'New here? Create account'}</button><p className="tiny">Use the same account on your iPhone and computer to sync records.</p></section></main>
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-icon"><Coffee/></div><div><b>PRETTY BAKE</b><small>COFFEE ACCOUNT</small></div></div><nav>{[['overview','Overview'],['sales','Daily Sales'],['expenses','Expenses'],['menu','Menu & Cost'],['reports','Monthly Report']].map(([id,label])=><button key={id} className={tab===id?'nav active':'nav'} onClick={()=>setTab(id)}>{label}</button>)}</nav><button className="logout" onClick={()=>signOut(auth)}><LogOut size={16}/> Sign out</button></aside>
  <main className="main"><header><div><p className="eyebrow">YOUR BUSINESS AT A GLANCE</p><h1>{({overview:'Overview',sales:'Daily Sales',expenses:'Expenses',menu:'Menu & Cost',reports:'Monthly Report'})[tab]}</h1></div><div className="month"><CalendarDays size={17}/><input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></div></header>
  {message&&<div className="notice" onClick={()=>setMessage('')}>{message} <X size={14}/></div>}
  {tab==='overview'&&<><div className="cards"><Stat icon={<TrendingUp/>} label="Total Sales" value={money(totalSales)}/><Stat icon={<Receipt/>} label="Ingredient Cost" value={money(totalCost)}/><Stat icon={<Wallet/>} label="Other Expenses" value={money(totalExpenses)}/><Stat icon={<TrendingUp/>} label="Net Profit" value={money(net)} highlight/></div><div className="two-col"><section className="panel"><h2>Payment Summary</h2><div className="summary-row"><span>Cash</span><b>{money(cash)}</b></div><div className="summary-row"><span>KPay</span><b>{money(kpay)}</b></div><div className="summary-row"><span>Gross profit</span><b>{money(gross)}</b></div><div className="summary-row"><span>Drinks / items sold</span><b>{sold}</b></div></section><section className="panel"><h2>Quick entry</h2><p className="muted">Record a sale or expense.</p><div className="quick"><button className="primary" onClick={()=>setTab('sales')}><Plus size={16}/> Add sale</button><button className="secondary" onClick={()=>setTab('expenses')}><Plus size={16}/> Add expense</button></div></section></div><Records title="Recent sales" rows={filteredSales.slice(0,6)} remove={id=>removeItem('sales',id)} /></>}
  {tab==='sales'&&<><section className="panel"><h2>Add daily sale</h2><form onSubmit={addSale} className="form-grid"><label>Date<input type="date" value={saleDate} onChange={e=>setSaleDate(e.target.value)}/></label>
    <label>Menu item
      <select value={saleMenu} onChange={e=>setSaleMenu(e.target.value)}>
        {menu.map(m=><option key={m[0]} value={m[0]}>{m[0]}</option>)}
      </select>
    </label>
    <label>Temperature
    <select
        value={temperature}
        onChange={e => setTemperature(e.target.value)}
    >
      <option value="Hot">Hot</option>
      <option value="Iced">Iced</option>
    </select>
  </label><label>Quantity<input type="number" min="1" value={qty} onChange={e=>setQty(e.target.value)}/></label><label>Unit price (Ks)<input type="number" min="0" value={salePrice} onChange={e=>setSalePrice(e.target.value)}/></label><label>Unit ingredient cost (Ks)<input type="number" min="0" value={saleCost} onChange={e=>setSaleCost(e.target.value)}/></label><label>Payment<select value={payment} onChange={e=>setPayment(e.target.value)}><option>Cash</option><option>KPay</option><option>Other</option></select></label><div className="total-preview"><span>Sale total</span><b>{money(qty*salePrice)}</b><small>Estimated ingredient cost: {money(qty*saleCost)}</small></div><button className="primary" disabled={busy}><Plus size={16}/> {busy?'Saving…':'Save sale'}</button></form></section><Records title="Sales this month" rows={filteredSales} remove={id=>removeItem('sales',id)}/></>}
  {tab==='expenses'&&<><section className="panel"><h2>Add expense</h2><form onSubmit={addExpense} className="form-grid"><label>Date<input type="date" value={expenseDate} onChange={e=>setExpenseDate(e.target.value)}/></label><label>Expense name<input required value={expenseName} onChange={e=>setExpenseName(e.target.value)} placeholder="Milk, beans, cups, electricity…"/></label><label>Amount (Ks)<input required type="number" min="1" value={expenseAmount} onChange={e=>setExpenseAmount(e.target.value)} placeholder="0"/></label><label>Note<input value={expenseNote} onChange={e=>setExpenseNote(e.target.value)} placeholder="Optional"/></label><button className="primary"><Plus size={16}/> Save expense</button></form></section><Records title="Expenses this month" rows={filteredExpenses} expense remove={id=>removeItem('expenses',id)}/></>}
  {tab==='menu'&&<><section className="panel"><h2>Add menu item</h2><form onSubmit={saveMenu} className="form-grid"><label>Menu name<input required value={newName} onChange={e=>setNewName(e.target.value)} placeholder="e.g. Mocha"/></label><label>Selling price (Ks)<input type="number" min="0" value={newPrice} onChange={e=>setNewPrice(e.target.value)} required/></label><label>Ingredient cost per item (Ks)<input type="number" min="0" value={newCost} onChange={e=>setNewCost(e.target.value)}/></label><button className="primary"><Plus size={16}/> Add menu</button></form></section><section className="panel"><h2>Menu & default cost</h2><p className="muted">Default values help fill in sales. You can adjust price and cost when entering each sale.</p>{menu.map((m,i)=><div className="summary-row" key={m[3]||m[0]}><span>{m[0]}</span><b>{money(m[1])} <small className="muted">· cost {money(m[2])}</small></b></div>)}</section></>}
  {tab==='reports'&&<><div className="cards"><Stat label="Sales" value={money(totalSales)}/><Stat label="Ingredient cost" value={money(totalCost)}/><Stat label="Other expenses" value={money(totalExpenses)}/><Stat label="Net profit" value={money(net)} highlight/></div><section className="panel"><h2>{month} summary</h2><div className="summary-row"><span>Total items sold</span><b>{sold}</b></div><div className="summary-row"><span>Gross profit (sales − ingredient cost)</span><b>{money(gross)}</b></div><div className="summary-row"><span>Net profit (gross profit − other expenses)</span><b>{money(net)}</b></div><div className="summary-row"><span>Cash received</span><b>{money(cash)}</b></div><div className="summary-row"><span>KPay received</span><b>{money(kpay)}</b></div></section>{days.map(d=><section className="panel day" key={d}><h3>{d}</h3><span>Sales: {money(filteredSales.filter(x=>x.date===d).reduce((a,x)=>a+x.total,0))}</span><span>Expenses: {money(filteredExpenses.filter(x=>x.date===d).reduce((a,x)=>a+x.amount,0))}</span></section>)}</>}
  <footer>Pretty Bake · Coffee Takeaway Account · MMK</footer></main></div>
}
function Stat({icon,label,value,highlight}){return <section className={`stat ${highlight?'highlight':''}`}><div className="stat-top"><span>{label}</span>{icon}</div><strong>{value}</strong></section>}
function Records({title,rows,remove,expense}){return <section className="panel records"><h2>{title}</h2>{!rows.length?<p className="muted">No records for this month yet.</p>:rows.map(x=><div className="record" key={x.id}><div><b>{expense?x.name:`${x.item} × ${x.qty}`}</b><small>{x.date} · {expense?(x.note||'Expense'):x.payment}</small></div><strong>{money(expense?x.amount:x.total)}</strong><button className="icon-btn" onClick={()=>remove(x.id)} aria-label="Delete"><Trash2 size={16}/></button></div>)}</section>}
function Setup(){return <main className="auth-wrap"><section className="auth-card"><div className="brand-icon"><Coffee/></div><h1>Connect Firebase</h1><p className="muted">Copy <b>.env.example</b> to <b>.env</b>, then add your Firebase web app configuration. Follow SETUP.md.</p></section></main>}