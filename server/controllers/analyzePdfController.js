/**
 * analyzePdfController.js
 *
 * Thin controller for PDF uploads.
 * Multer middleware puts the uploaded file in req.file.
 */

const { analyzeNewspaperPdf } = require("../services/analyzePdfService");

const analyzePdfController = async (req, res) => {
    try {
        // Multer puts the file here — check it exists
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No PDF file uploaded. Please attach a PDF file.",
            });
        }

        // Only accept PDF files
        if (req.file.mimetype !== "application/pdf") {
            return res.status(415).json({
                success: false,
                message: "Invalid file type. Only PDF files are accepted.",
            });
        }

        if (req.file.buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
            return res.status(415).json({ success: false, message: "The uploaded file is not a valid PDF." });
        }

        // Delegate to service — single Gemini call with PDF buffer
        const result = await analyzeNewspaperPdf(req.file.buffer);

        return res.status(200).json({
            success: true,
            totalTopics: result.topics.length,
            data: result,
        });

    } catch (error) {
        console.error("PDF analysis failed:", error.status || error.name);

        if (Number(error.status) === 429) {
            res.set("Retry-After", "60");
            return res.status(429).json({ success: false, message: "Gemini's usage limit is reached. Please try again later." });
        }
        return res.status(500).json({
            success: false,
            message: "Failed to analyze the PDF.",
        });
    }
};

module.exports = analyzePdfController;
