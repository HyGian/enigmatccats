import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import connectDB from './config/mongodb.js'
import connectCloudinary from './config/cloudinary.js'
import user from './routes/user.js'
import product from './routes/Product.js'
import cart from './routes/cart.js'
import Order from './routes/Order.js'
import coupon from './routes/coupon.js'
import vnpay from './routes/vnpay.js'
import chatbot from './routes/chatbot.js'
import category from './routes/category.js'
import recommendation from './routes/recommendation.js'
import { loadIndexFromDB } from './services/ragService.js'
import { createClient } from 'redis';
import RedisStore from 'rate-limit-redis';
import rateLimit from 'express-rate-limit';
import { redisClient, connectRedis } from './config/redis.js';

//App Config
const app = express()
const port = process.env.PORT || 4000

app.use(express.json())
app.use(cors())

await connectRedis();

const securityLimiter = rateLimit({
    store: new RedisStore({
        sendCommand: (...args) => redisClient.sendCommand(args),
    }),
    windowMs: 1 * 60 * 1000, 
    max: 5, 
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: "Đợi 1 phút"
        });
    }
});

app.set('trust proxy', 1);

app.use('/api/user/login', securityLimiter);
app.use('/api/user/register', securityLimiter);

const initializeServer = async () => {
    await connectDB()
    await connectCloudinary()

    console.log('[Server] Loading RAG product index from database...')
    loadIndexFromDB().then(() => {
        console.log('[Server] RAG product index ready')
    }).catch(err => {
        console.error('[Server] RAG index load failed:', err.message)
    })
}

initializeServer()

// api endpoints
app.use('/api/user', user)
app.use('/api/product', product)
app.use('/api/cart', cart)
app.use('/api/order', Order)
app.use('/api/coupon', coupon)
app.use('/api/vnpay', vnpay)
app.use('/api/chatbot', chatbot)
app.use('/api/category', category)
app.use('/api/recommendation', recommendation)

app.get('/', (req, res) => {
    res.send("API Working")
})

app.listen(port, () => console.log('Server started on PORT : ' + port))