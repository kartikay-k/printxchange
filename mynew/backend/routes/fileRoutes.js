// fileRoutes.js
const express = require('express');
const router = express.Router();
const upload = require('../middlewares/multer'); // your multer middleware
const fileController = require('../controllers/fileController');
const auth = require('../middlewares/auth'); // if this route needs authentication

router.post('/processPdfAndUpload', auth, upload.single('file'), fileController.processPdfAndUpload);

module.exports = router;
