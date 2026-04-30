const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || '');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

app.post('/create-payment-intent', async (req, res) => {
  try {
    const { amount } = req.body;
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'usd',
    });
    res.send({ clientSecret: paymentIntent.client_secret });
  } catch (e) {
    console.log("Stripe Error:", e.message);
    res.status(500).send({ error: e.message });
  }
});

app.listen(3000, () => console.log('Backend Running Port 3000'));