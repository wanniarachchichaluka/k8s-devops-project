const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
const PORT = 3000;

app.use(express.json());

const mongoUri = process.env.MONGO_URI;

// Connect to MongoDB
let db;

async function connectToMongo() {
  try {
    const client = new MongoClient(mongoUri); // no options needed
    await client.connect();
    db = client.db(); // defaults to database in URI, e.g., backenddb
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('MongoDB connection error:', err);
  }
}

// Call the connection function
connectToMongo();

// Root endpoint
app.get('/', (req, res) => {
  const message = process.env.TEST_MESSAGE || 'K8s backend working';
  res.send(message);
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// Fetch MongoDB collections
app.get('/collections', async (req, res) => {
  if (!db) return res.status(500).send('DB not connected');
  try {
    const collections = await db.listCollections().toArray();
    res.json(collections);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

const COLLECTION = 'items';

app.post('/items', async (req, res) => {
  if (!db) return res.status(500).send('DB not connected');

  try {
    const item = req.body;

    const result = await db.collection(COLLECTION).insertOne(item);

    res.status(201).json({
      message: 'Item created',
      id: result.insertedId
    });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/items', async (req, res) => {
  if (!db) return res.status(500).send('DB not connected');

  try {
    const items = await db.collection(COLLECTION).find().toArray();
    res.json(items);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.put('/items/:id', async (req, res) => {
  if (!db) return res.status(500).send('DB not connected');

  try {
    const id = req.params.id;
    const updateData = req.body;

    const result = await db.collection(COLLECTION).updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    res.json({
      message: 'Item updated',
      modifiedCount: result.modifiedCount
    });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.delete('/items/:id', async (req, res) => {
  if (!db) return res.status(500).send('DB not connected');

  try {
    const id = req.params.id;

    const result = await db.collection(COLLECTION).deleteOne({
      _id: new ObjectId(id)
    });

    res.json({
      message: 'Item deleted',
      deletedCount: result.deletedCount
    });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});