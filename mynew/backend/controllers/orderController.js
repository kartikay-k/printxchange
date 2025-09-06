const fs = require('fs');
const pdfParse = require('pdf-parse');
const { OpenAI } = require('openai');
const cloudinary = require('../utils/cloudinary');
const PrintOrder = require('../models/PrintOrder');
const User = require('../models/User');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Helper: Extract text from uploaded PDF, return error if no readable text
async function extractTextFromPdf(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const pdfData = await pdfParse(dataBuffer);
  const text = pdfData.text;
  if (!text || text.trim().length === 0) {
    throw new Error('No readable text found in PDF');
  }
  return text;
}

// 1. Summarize PDF content
exports.extractAndSummarize = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const text = await extractTextFromPdf(req.file.path);

    const summaryResponse = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Summarize the following document content briefly:\n\n${text.slice(0, 4000)}`,
        },
      ],
    });

    const summary = summaryResponse.choices[0].message.content;

    // Upload PDF
    const uploadRes = await cloudinary.uploader.upload(req.file.path, {
      resource_type: 'raw',
      folder: 'printxchange_pdfs',
    });

    fs.unlinkSync(req.file.path);

    res.status(200).json({
      message: 'PDF uploaded and summarized successfully',
      fileUrl: uploadRes.secure_url,
      summary,
    });
  } catch (error) {
    console.error('Summarization error:', error);
    res.status(500).json({ error: error.message || 'Failed to summarize PDF' });
  }
};

// 2. Clarity & Quality suggestions
exports.qualitySuggestions = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const text = await extractTextFromPdf(req.file.path);

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Analyze the following document content and provide suggestions to improve clarity, readability, and print quality. Mention things like font size, spacing, grammar, or other helpful tips:\n\n${text.slice(0, 4000)}`,
        },
      ],
    });

    const suggestions = response.choices[0].message.content;

    fs.unlinkSync(req.file.path);

    res.status(200).json({
      message: 'Quality suggestions generated successfully',
      suggestions,
    });
  } catch (error) {
    console.error('Quality suggestion error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate quality suggestions' });
  }
};

// 3. Auto-tagging / Categorization
exports.autoTagDocument = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const text = await extractTextFromPdf(req.file.path);

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Provide 5 concise tags/categories for the following document content:\n\n${text.slice(0, 4000)}`,
        },
      ],
    });

    const tagsRaw = response.choices[0].message.content;
    const tags = tagsRaw
      .split(/[\n,]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    fs.unlinkSync(req.file.path);

    res.status(200).json({
      message: 'Auto-tags generated successfully',
      tags,
    });
  } catch (error) {
    console.error('Auto-tagging error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate tags' });
  }
};

// 4. Content validation (grammar, plagiarism hints)
exports.validateContent = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const text = await extractTextFromPdf(req.file.path);

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Check the following document content for grammar errors, writing quality, and potential plagiarism concerns. Provide a detailed report:\n\n${text.slice(0, 4000)}`,
        },
      ],
    });

    const validationReport = response.choices[0].message.content;

    fs.unlinkSync(req.file.path);

    res.status(200).json({
      message: 'Content validation report generated successfully',
      validationReport,
    });
  } catch (error) {
    console.error('Content validation error:', error);
    res.status(500).json({ error: error.message || 'Failed to validate content' });
  }
};

// 5. Personalized recommendations based on user print history
exports.getRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;

    const orders = await PrintOrder.find({ userId });

    if (!orders.length) {
      return res.status(200).json({
        message: 'No print history found, showing default recommendations',
        recommendations: ['Lecture notes', 'Math textbooks', 'Lab manuals'],
      });
    }

    const combinedContent = orders.map((o) => o.fileUrl).join('\n');

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Based on this user's previous print orders (links or descriptions):\n${combinedContent}\n\nRecommend 5 types of documents or print materials they might want next.`,
        },
      ],
    });

    const recommendationsRaw = response.choices[0].message.content;

    const recommendations = recommendationsRaw
      .split(/[\n,]+/)
      .map((r) => r.trim())
      .filter((r) => r.length > 0);

    res.status(200).json({
      message: 'Personalized recommendations generated successfully',
      recommendations,
    });
  } catch (error) {
    console.error('Recommendation error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate recommendations' });
  }
};
