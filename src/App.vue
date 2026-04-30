<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import axios from 'axios'

const products = ref([])
const cart = ref(JSON.parse(localStorage.getItem('kigali_cart')) || [])
const wishlist = ref(JSON.parse(localStorage.getItem('kigali_wishlist')) || [])
const view = ref('shop')
const searchQuery = ref('')
const selectedCategory = ref('All')
const loading = ref(true)
const isProcessing = ref(false)

const customer = ref({ 
  name: '', 
  email: '', 
  address: '', 
  bankId: '' 
})

const stripe = ref(null)
const elements = ref(null)
const cardElement = ref(null)

const localInventory = [
  { id: 101, title: "Kigali ProBook Laptop 15\"", price: 1250.00, category: "electronics", image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=500" },
  { id: 102, title: "Elite Smartphone Z-100", price: 899.00, category: "electronics", image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500" },
  { id: 103, title: "Wireless Noise-Cancel Buds", price: 150.00, category: "electronics", image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500" },
  { id: 104, title: "Ultra-Wide Gaming Monitor", price: 450.00, category: "electronics", image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500" },
  { id: 105, title: "Mechanical RGB Keyboard", price: 120.00, category: "electronics", image: "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=500" },
  { id: 106, title: "Smart Watch Series Tech", price: 299.00, category: "electronics", image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500" },
  { id: 107, title: "External SSD 2TB Gold", price: 210.00, category: "electronics", image: "https://images.unsplash.com/photo-1531492746076-1a1bd9ad2175?w=500" },
  { id: 108, title: "Premium Tech Backpack", price: 85.00, category: "men's clothing", image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500" },
  { id: 109, title: "Designer Gold Chain", price: 550.00, category: "jewelery", image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=500" },
  { id: 110, title: "Professional Studio Mic", price: 199.00, category: "electronics", image: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=500" }
]

onMounted(async () => {
  try {
    const res = await axios.get('https://fakestoreapi.com/products')
    products.value = res.data.length ? res.data : localInventory
  } catch (e) {
    products.value = localInventory
  } finally {
    loading.value = false
  }

  if (window.Stripe) {
    stripe.value = window.Stripe('pk_test_51TREMTKYPKZN7NK4LzYJfdeVUy8psOoYwTldICcrwx2d0ymo6iVClHl5H9FqoOP2vsdWyfoRqvL3iQbuLJWBUDms005AYv70OE')
  }
})

const filteredProducts = computed(() => {
  return products.value.filter(p => {
    const s = p.title.toLowerCase().includes(searchQuery.value.toLowerCase())
    const c = selectedCategory.value === 'All' || p.category === selectedCategory.value
    return s && c
  })
})

const totalPrice = computed(() => cart.value.reduce((a, b) => a + (b.price * b.qty), 0).toFixed(2))

const addToCart = (p) => {
  const item = cart.value.find(i => i.id === p.id)
  if (item) item.qty++
  else cart.value.push({ ...p, qty: 1 })
  localStorage.setItem('kigali_cart', JSON.stringify(cart.value))
}

const toggleWish = (p) => {
  const i = wishlist.value.findIndex(x => x.id === p.id)
  if (i > -1) wishlist.value.splice(i, 1)
  else wishlist.value.push(p)
  localStorage.setItem('kigali_wishlist', JSON.stringify(wishlist.value))
}

const startCheckout = async () => {
  view.value = 'checkout'
  await nextTick()
  if (stripe.value && !cardElement.value) {
    elements.value = stripe.value.elements()
    cardElement.value = elements.value.create('card')
    cardElement.value.mount('#card-element')
  }
}

const handlePayment = async () => {
  if (!customer.value.name.trim() || !customer.value.email.trim() || !customer.value.bankId.trim()) {
    alert("Please fill Name, Email, and Account Number!")
    return
  }
  
  isProcessing.value = true
  try {
    const res = await axios.post('http://localhost:3000/create-payment-intent', { amount: totalPrice.value })
    const result = await stripe.value.confirmCardPayment(res.data.clientSecret, {
      payment_method: { card: cardElement.value }
    })
    
    if (result.paymentIntent?.status === 'succeeded') {
      cart.value = []
      localStorage.removeItem('kigali_cart')
      view.value = 'success'
    } else if (result.error) {
      alert(result.error.message)
    }
  } catch (e) {
    alert("Backend Server Error")
  } finally {
    isProcessing.value = false
  }
}
</script>

<template>
  <div class="kt-app">
    <header class="kt-nav">
      <div class="container flex-nav">
        <h1 @click="view = 'shop'">KIGALI<span>TECH</span></h1>
        <div class="kt-search"><input v-model="searchQuery" placeholder="Search..." /></div>
        <div class="kt-icons">
          <button @click="view = 'wishlist'">❤️ {{ wishlist.length }}</button>
          <button @click="view = 'cart'">🛒 {{ cart.length }}</button>
        </div>
      </div>
    </header>

    <nav class="kt-cats" v-if="view === 'shop'">
      <div class="container flex-cats">
        <button v-for="c in ['All', 'electronics', 'jewelery', 'men\'s clothing']" 
                :key="c" :class="{ active: selectedCategory === c }" @click="selectedCategory = c">{{ c }}</button>
      </div>
    </nav>

    <main class="container kt-main">
      <div v-if="loading" class="kt-loading">LOADING...</div>

      <div v-if="view === 'shop' && !loading">
        <div class="kt-grid">
          <div v-for="p in filteredProducts" :key="p.id" class="kt-card">
            <div class="kt-img"><img :src="p.image" /></div>
            <h3>{{ p.title }}</h3>
            <div class="kt-price">${{ p.price }}</div>
            <div class="kt-actions">
              <button class="btn-add" @click="addToCart(p)">ADD TO CART</button>
              <button class="btn-wish" @click="toggleWish(p)">{{ wishlist.find(x => x.id === p.id) ? '❤️' : '🤍' }}</button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="view === 'cart'" class="kt-cart">
        <h2>Cart</h2>
        <div v-if="cart.length === 0">Empty</div>
        <div v-else>
          <div v-for="i in cart" :key="i.id" class="kt-row">
            <img :src="i.image" width="50" />
            <div class="kt-info"><h4>{{ i.title }}</h4><p>${{ i.price }} x {{ i.qty }}</p></div>
            <button @click="cart = cart.filter(x => x.id !== i.id)">REMOVE</button>
          </div>
          <div class="kt-total">
            <h3>Total: ${{ totalPrice }}</h3>
            <button class="btn-pay" @click="startCheckout">CHECKOUT</button>
          </div>
        </div>
      </div>

      <div v-if="view === 'wishlist'">
        <h2>Wishlist</h2>
        <div class="kt-grid">
          <div v-for="p in wishlist" :key="p.id" class="kt-card">
            <img :src="p.image" />
            <h3>{{ p.title }}</h3>
            <button class="btn-add" @click="addToCart(p)">MOVE TO CART</button>
          </div>
        </div>
      </div>

      <div v-if="view === 'checkout'" class="kt-checkout">
        <h2>Secure Checkout</h2>
        <div class="kt-form">
          <input v-model="customer.name" type="text" placeholder="Full Name" />
          <input v-model="customer.email" type="email" placeholder="Email Address" />
          <input v-model="customer.address" type="text" placeholder="Physical Address" />
          <input v-model="customer.bankId" type="text" placeholder="Account Number" />
          <div id="card-element"></div>
          <button class="btn-pay" @click="handlePayment" :disabled="isProcessing">
            {{ isProcessing ? 'PROCESSING...' : 'PAY $' + totalPrice }}
          </button>
        </div>
      </div>

      <div v-if="view === 'success'" class="kt-success">
        <h2>Success!</h2>
        <p>Order confirmed for {{ customer.name }}.</p>
        <button class="btn-add" @click="view = 'shop'">HOME</button>
      </div>
    </main>

    <footer class="kt-footer">© 2026 Kigali Tech Store</footer>
  </div>
</template>

<style>
:root { --blue: #00A1DE; --yellow: #FAD201; --green: #20603D; --bg: #f8f9fa; }
body { margin: 0; font-family: sans-serif; background: var(--bg); color: #333; }
.container { max-width: 1000px; margin: 0 auto; padding: 0 20px; }
.kt-nav { background: var(--blue); color: #fff; padding: 1.2rem 0; }
.flex-nav { display: flex; justify-content: space-between; align-items: center; }
h1 span { color: var(--yellow); }
.kt-search input { padding: 8px; border-radius: 4px; border: none; width: 200px; }
.kt-icons button { background: none; border: none; color: #fff; cursor: pointer; margin-left: 10px; font-size: 1rem; }
.kt-cats { background: var(--green); padding: 10px 0; }
.flex-cats { display: flex; gap: 15px; }
.flex-cats button { background: none; border: none; color: #fff; cursor: pointer; font-size: 0.8rem; text-transform: uppercase; }
.flex-cats button.active { color: var(--yellow); font-weight: bold; }
.kt-main { padding: 40px 0; min-height: 70vh; }
.kt-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px; }
.kt-card { background: #fff; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); display: flex; flex-direction: column; }
.kt-img { height: 150px; display: flex; justify-content: center; align-items: center; margin-bottom: 10px; }
.kt-img img { max-height: 100%; max-width: 100%; object-fit: contain; }
.kt-price { font-weight: bold; color: var(--green); margin: 10px 0; font-size: 1.2rem; }
.btn-add { background: var(--blue); color: #fff; border: none; padding: 10px; cursor: pointer; width: 100%; border-radius: 4px; font-weight: bold; }
.kt-row { display: flex; align-items: center; gap: 15px; background: #fff; padding: 15px; margin-bottom: 10px; border-radius: 8px; }
.kt-info { flex: 1; }
.kt-checkout { max-width: 450px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
.kt-form input { width: 100%; padding: 12px; margin-bottom: 12px; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem; }
#card-element { border: 1px solid #ddd; padding: 12px; margin: 10px 0; border-radius: 4px; background: #fafafa; }
.btn-pay { background: var(--green); color: #fff; width: 100%; padding: 15px; border: none; cursor: pointer; border-radius: 4px; font-weight: bold; font-size: 1.1rem; }
.kt-footer { background: #222; color: #777; text-align: center; padding: 25px 0; font-size: 0.8rem; }
.kt-loading { text-align: center; padding: 50px; font-weight: bold; color: var(--blue); }
.kt-success { text-align: center; padding: 50px; }
</style>