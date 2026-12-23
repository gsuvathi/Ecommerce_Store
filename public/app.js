const API = "/api";
let products = [], cart = JSON.parse(localStorage.getItem("everydayCart") || "[]");
let token = localStorage.getItem("everydayToken") || "", mode = "login";
const $ = id => document.getElementById(id);
const money = n => "₹" + Number(n).toLocaleString("en-IN");
function saveCart(){localStorage.setItem("everydayCart",JSON.stringify(cart));$("cartCount").textContent=cart.reduce((n,x)=>n+x.quantity,0)}
async function request(path, options={}) {
  const res = await fetch(API+path,{...options,headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{}),...(options.headers||{})}});
  const data=await res.json(); if(!res.ok) throw new Error(data.message||"Something went wrong."); return data;
}
async function loadProducts(){try{products=await request("/products");renderProducts()}catch(e){$("productGrid").innerHTML="<p>Could not load products. Check that the server and MongoDB are running.</p>"}}
function renderProducts(){$("productGrid").innerHTML=products.map(p=>`<article class="product"><div class="product-art">${p.image||"📦"}</div><div class="product-info"><small>${p.category||"General"}</small><h3>${p.name}</h3><p class="muted">${p.description||""}</p><div class="product-bottom"><strong>${money(p.price)}</strong><button class="add-btn" onclick="addToCart('${p._id}')">Add to cart</button></div></div></article>`).join("")}
function addToCart(id){const p=products.find(x=>x._id===id);if(!p)return;const found=cart.find(x=>x.productId===id);if(found)found.quantity++;else cart.push({productId:id,name:p.name,price:p.price,quantity:1});saveCart();$("productMessage").textContent=p.name+" added to your cart."}
function renderCart(){$("cartItems").innerHTML=cart.length?cart.map(x=>`<div class="cart-line"><span>${x.name}<br><small>${money(x.price)} × ${x.quantity}</small></span><span>${money(x.price*x.quantity)} <button onclick="removeItem('${x.productId}')">Remove</button></span></div>`).join(""):"<p class='muted'>Your cart is empty. Add something you like.</p>";$("cartTotal").textContent=money(cart.reduce((n,x)=>n+x.price*x.quantity,0));$("checkoutBtn").disabled=!cart.length}
function removeItem(id){cart=cart.filter(x=>x.productId!==id);saveCart();renderCart()}
function openAccount(){mode="login";updateAccountMode();$("accountMessage").textContent="";$("accountDialog").showModal()}
function updateAccountMode(){$("accountTitle").textContent=mode==="login"?"Welcome back":"Create your account";$("nameField").classList.toggle("hidden",mode==="login");$("nameField").required=mode==="register";$("accountSubmit").textContent=mode==="login"?"Login":"Create account";$("loginTab").classList.toggle("active",mode==="login");$("registerTab").classList.toggle("active",mode==="register")}
$("loginTab").onclick=()=>{mode="login";updateAccountMode()};$("registerTab").onclick=()=>{mode="register";updateAccountMode()};
$("accountBtn").onclick=openAccount;
$("accountForm").onsubmit=async e=>{e.preventDefault();try{const data=await request("/auth/"+mode,{method:"POST",body:JSON.stringify({name:$("nameField").value,email:$("emailField").value,password:$("passwordField").value})});token=data.token;localStorage.setItem("everydayToken",token);$("accountBtn").textContent="Hi, "+data.user.name.split(" ")[0];$("accountDialog").close();}catch(err){$("accountMessage").textContent=err.message}};
$("cartBtn").onclick=()=>{renderCart();$("cartDialog").showModal()};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$("checkoutBtn").onclick=async()=>{if(!token){$("cartMessage").textContent="Please log in before placing an order.";openAccount();return}try{const result=await request("/orders",{method:"POST",body:JSON.stringify({items:cart})});cart=[];saveCart();renderCart();$("cartMessage").textContent=result.message+" Order total: "+money(result.order.total); }catch(e){$("cartMessage").textContent=e.message}};
$("ordersBtn").onclick=async()=>{if(!token){openAccount();return}try{const orders=await request("/orders/my");$("ordersList").innerHTML=orders.length?orders.map(o=>`<div class="order-card"><strong>Order · ${new Date(o.createdAt).toLocaleDateString()}</strong><p>${o.items.map(i=>i.name+" × "+i.quantity).join(", ")}</p><strong>${money(o.total)} · ${o.status}</strong></div>`).join(""):"<p class='muted'>You have not placed any orders yet.</p>";$("ordersSection").classList.remove("hidden");$("ordersSection").scrollIntoView({behavior:"smooth"})}catch(e){alert(e.message)}};
$("closeOrders").onclick=()=>$("ordersSection").classList.add("hidden");
if(token)$("accountBtn").textContent="My account";saveCart();loadProducts();