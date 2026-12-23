require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const User = mongoose.model("User", new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
}, { timestamps: true }));

const Product = mongoose.model("Product", new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  category: String,
  image: String,
  stock: { type: Number, default: 10 }
}, { timestamps: true }));

const Order = mongoose.model("Order", new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: [{ product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" }, name: String, price: Number, quantity: Number }],
  total: Number,
  status: { type: String, default: "Placed" }
}, { timestamps: true }));

function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return res.status(401).json({ message: "Please log in first." });
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { return res.status(401).json({ message: "Your session has expired. Please log in again." }); }
}

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "Name, email and password are required." });
    if (password.length < 6) return res.status(400).json({ message: "Password must contain at least 6 characters." });
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ message: "An account with this email already exists." });
    const user = await User.create({ name, email: email.toLowerCase(), password: await bcrypt.hash(password, 10) });
    const token = jwt.sign({ id: user._id, name: user.name }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) { res.status(500).json({ message: "Could not create account.", error: error.message }); }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const user = await User.findOne({ email: (req.body.email || "").toLowerCase() });
    if (!user || !(await bcrypt.compare(req.body.password || "", user.password)))
      return res.status(401).json({ message: "Invalid email or password." });
    const token = jwt.sign({ id: user._id, name: user.name }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) { res.status(500).json({ message: "Login failed.", error: error.message }); }
});

app.get("/api/products", async (req, res) => {
  try { res.json(await Product.find().sort({ createdAt: -1 })); }
  catch (error) { res.status(500).json({ message: "Could not load products." }); }
});
app.get("/api/products/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json(product);
  } catch { res.status(400).json({ message: "Invalid product ID." }); }
});

app.post("/api/orders", auth, async (req, res) => {
  try {
    const items = req.body.items;
    if (!Array.isArray(items) || !items.length) return res.status(400).json({ message: "Your cart is empty." });
    const orderItems = [];
    let total = 0;
    for (const item of items) {
      const product = await Product.findById(item.productId);
      const quantity = Number(item.quantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: "One of the cart items is invalid." });
      if (product.stock < quantity) return res.status(400).json({ message: `${product.name} does not have enough stock.` });
      product.stock -= quantity;
      await product.save();
      orderItems.push({ product: product._id, name: product.name, price: product.price, quantity });
      total += product.price * quantity;
    }
    const order = await Order.create({ user: req.user.id, items: orderItems, total });
    res.status(201).json({ message: "Order placed successfully.", order });
  } catch (error) { res.status(500).json({ message: "Could not place order.", error: error.message }); }
});
app.get("/api/orders/my", auth, async (req, res) => {
  try { res.json(await Order.find({ user: req.user.id }).sort({ createdAt: -1 })); }
  catch { res.status(500).json({ message: "Could not load your orders." }); }
});

async function seedProducts() {
  if (await Product.countDocuments()) return;
  await Product.insertMany([
    { name: "Everyday Backpack", description: "A simple and durable backpack for daily use.", price: 899, category: "Accessories", image: "🎒", stock: 15 },
    { name: "Wireless Headphones", description: "Comfortable headphones for music and calls.", price: 1499, category: "Electronics", image: "🎧", stock: 12 },
    { name: "Classic Wrist Watch", description: "A clean everyday watch with a simple design.", price: 1199, category: "Accessories", image: "⌚", stock: 8 },
    { name: "Desk Lamp", description: "A compact lamp for your study table.", price: 699, category: "Home", image: "💡", stock: 20 },
    { name: "Water Bottle", description: "Reusable bottle for school, college and travel.", price: 299, category: "Lifestyle", image: "🧴", stock: 25 },
    { name: "Running Shoes", description: "Lightweight shoes for everyday walks and runs.", price: 1899, category: "Fashion", image: "👟", stock: 10 }
  ]);
  console.log("Sample products added.");
}

const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI)
  .then(async () => { console.log("MongoDB connected."); await seedProducts(); app.listen(PORT, () => console.log(`Store running at http://localhost:${PORT}`)); })
  .catch(error => { console.error("MongoDB connection failed:", error.message); process.exit(1); });
