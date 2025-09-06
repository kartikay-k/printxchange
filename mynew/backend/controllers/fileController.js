const fs = require('fs');
const pdfParse = require('pdf-parse');
const { OpenAI } = require('openai');
const cloudinary = require('../utils/cloudinary');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const isMockMode = process.env.MOCK_OPENAI === 'true'; // Control via env var

exports.processPdfAndUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    if (req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ error: 'Only PDF files are supported for AI processing' });
    }

    const filePath = req.file.path;
    const pdfBuffer = fs.readFileSync(filePath);

    // Extract text from PDF
    const data = await pdfParse(pdfBuffer);
    const extractedText = data.text;

    if (!extractedText || extractedText.trim().length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'No readable text found in PDF' });
    }

    const prompt = `
You are an AI assistant to help analyze a document for printing.
Please do the following based on the document content:

1. Provide a concise summary of the document.
2. Give suggestions to improve document clarity or typography (e.g., font size, readability).
3. Provide 3-5 relevant tags/categories that describe the document.
4. Check for any obvious content quality issues or plagiarism concerns.

Document Content:
"""
${extractedText.substring(0, 3000)}  // Limit input size for token constraints
"""

Please respond in JSON format with these keys: summary, claritySuggestions, tags, validationFeedback
    `;

    let aiResponseText;

    if (isMockMode) {
      // Mock AI response for testing or quota exceeded
      aiResponseText = JSON.stringify({
        summary: "This is a mocked summary of your PDF content.",
        claritySuggestions: "Consider using a larger font size and improving line spacing.",
        tags: ["Education", "Lecture Notes", "PDF"],
        validationFeedback: "No plagiarism detected, writing is clear.",
      });
    } else {
      const openaiResponse = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
      });
      aiResponseText = openaiResponse.choices[0].message.content;
    }

    // Parse AI JSON response safely
    let aiData = {};
    try {
      aiData = JSON.parse(aiResponseText);
    } catch (e) {
      // If parsing fails, fallback to raw text in summary field
      aiData = { summary: aiResponseText, claritySuggestions: '', tags: [], validationFeedback: '' };
    }

    // Upload original PDF to Cloudinary
    const uploadRes = await cloudinary.uploader.upload(filePath, {
      resource_type: 'raw',
      folder: 'printxchange_documents',
    });

    // Cleanup local file
    fs.unlinkSync(filePath);

    // Respond with uploaded URL and AI data
    return res.status(200).json({
      message: 'PDF uploaded and AI processed successfully',
      url: uploadRes.secure_url,
      aiData,
    });
  } catch (error) {
    console.error('PDF AI processing error:', error);
    res.status(500).json({ error: 'Failed to process PDF' });
  }
};
