require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dns = require('dns');

// Force DNS to use Google's DNS to bypass local querySrv ECONNREFUSED errors
dns.setServers(['8.8.8.8']);

const comparisonRoutes = require('./routes/comparison');

const app = express();
app.use(cors());
// Increased limit for Figma JSON payloads
app.use(express.json({ limit: '50mb' }));

app.use('/api/comparison', comparisonRoutes);

// Add this route to receive data directly from the Figma plugin
app.post('/api/figma-webhook', (req, res) => {
    const { source, nodeData } = req.body;
    console.log("\n✅ Received UI tree directly from Figma Plugin!");
    console.log(`📦 Root Node Name: ${nodeData?.name}`);
    
    // SAVE IT TO MEMORY!
    global.latestFigmaData = nodeData;
    
    res.status(200).json({ success: true, message: "Received UI tree successfully" });
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB but don't block the server from starting if it fails (graceful degradation)
mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 3000 })
  .then(() => {
    console.log('Connected to MongoDB Atlas');
  })
  .catch((err) => console.error('MongoDB connection error (App will run in memory mode):', err.message));

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
