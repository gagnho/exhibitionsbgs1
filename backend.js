// server.js - Node.js/Express backend
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

// Parent Visit Schema
const parentVisitSchema = new mongoose.Schema({
    visitorId: String,
    timestamp: { type: Date, default: Date.now },
    userAgent: String,
    ipAddress: String
});

const ParentVisit = mongoose.model('ParentVisit', parentVisitSchema);

// Generate unique visitor ID based on browser fingerprinting
function generateVisitorId(userAgent, ipAddress) {
    const crypto = require('crypto');
    const fingerprint = `${userAgent}-${ipAddress}`;
    return crypto.createHash('md5').update(fingerprint).digest('hex');
}

// Endpoint to register a parent visit
app.post('/api/register-visit', async (req, res) => {
    try {
        const userAgent = req.get('user-agent');
        const ipAddress = req.ip;
        const visitorId = generateVisitorId(userAgent, ipAddress);

        // Check if this visitor already exists
        let visit = await ParentVisit.findOne({ visitorId });
        
        if (!visit) {
            visit = new ParentVisit({
                visitorId,
                userAgent,
                ipAddress
            });
            await visit.save();
        }

        // Get total unique parents and this parent's number
        const totalParents = await ParentVisit.distinct('visitorId').then(ids => ids.length);
        const allParents = await ParentVisit.distinct('visitorId');
        const parentNumber = allParents.indexOf(visitorId) + 1;

        res.json({
            success: true,
            visitorId,
            parentNumber,
            totalParents
        });
    } catch (error) {
        console.error('Error registering visit:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Endpoint to get current stats
app.get('/api/parent-stats', async (req, res) => {
    try {
        const totalParents = await ParentVisit.distinct('visitorId').then(ids => ids.length);
        res.json({
            success: true,
            totalParents
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});