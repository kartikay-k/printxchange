const express = require('express');
const router = express.Router();
const PrintOrder = require('../models/PrintOrder');
const cloudinary = require('../utils/cloudinary');
const upload = require('../middlewares/multer');
const fs = require('fs');
const auth = require('../middlewares/auth');

// Import controllers
const fileController = require('../controllers/fileController'); // for optimize-upload
const orderController = require('../controllers/orderController');

const {
  extractAndSummarize,
  qualitySuggestions,
  autoTagDocument,
  validateContent,
  getRecommendations,
} = orderController;

// Basic file upload route (upload to Cloudinary)
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const result = await cloudinary.uploader.upload(req.file.path, {
      resource_type: 'auto', // supports PDF, images, etc.
    });

    fs.unlinkSync(req.file.path);

    res.status(200).json({ url: result.secure_url });
  } catch (error) {
    res.status(500).json({ message: 'Upload failed', error: error.message });
  }
});

// AI-enhanced PDF optimization and upload
router.post('/optimize-upload', auth, upload.single('file'), fileController.processPdfAndUpload);

// Create print order with uploaded file URL
router.post('/create', auth, async (req, res) => {
  try {
    const { fileUrl } = req.body;
    if (!fileUrl) return res.status(400).json({ message: 'fileUrl is required' });

    const order = new PrintOrder({ userId: req.user.id, fileUrl });
    await order.save();

    res.status(201).json({ message: 'Order submitted', order });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get print orders for logged-in user
router.get('/my-orders', auth, async (req, res) => {
  try {
    const orders = await PrintOrder.find({ userId: req.user.id });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Admin: get all print orders with user info
router.get('/all', auth, async (req, res) => {
  if (req.user.email !== process.env.ADMIN_EMAIL)
    return res.status(403).json({ message: 'Forbidden' });

  try {
    const orders = await PrintOrder.find().populate('userId', 'name email');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Admin: update order status
router.put('/update/:id', auth, async (req, res) => {
  if (req.user.email !== process.env.ADMIN_EMAIL)
    return res.status(403).json({ message: 'Forbidden' });

  try {
    const { status } = req.body;
    await PrintOrder.findByIdAndUpdate(req.params.id, { status });
    res.json({ message: 'Status updated' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// --- AI Feature Routes ---

// 1. Extract text & summarize PDF
router.post('/extract-summarize', auth, upload.single('file'), extractAndSummarize);

// 2. Document quality & clarity suggestions
router.post('/quality-suggestions', auth, upload.single('file'), qualitySuggestions);

// 3. Auto-tagging / categorization
router.post('/auto-tag', auth, upload.single('file'), autoTagDocument);

// 4. Content validation / plagiarism detection
router.post('/content-validation', auth, upload.single('file'), validateContent);

// 5. Personalized recommendations based on user history
router.get('/recommendations', auth, getRecommendations);

module.exports = router;
