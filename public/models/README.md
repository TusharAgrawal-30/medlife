# Scanner assets

The browser uses the unmodified inference.onnx weights from PaddlePaddle under Apache 2.0 (LICENSE.txt).

- [Mobile detector](https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_det_onnx/tree/e6f4fa85f00e168c862bc462aebca69eef9b3d3d)
- [English recognizer](https://huggingface.co/PaddlePaddle/en_PP-OCRv5_mobile_rec_onnx/tree/3fafbc3b5dcf93dd72add9f48368be8a3a2cd33b)

characters.json is the English model's PostProcess.character_dict array from inference.yml in the same order. It contains characters only.

scripts/scanner.mjs copies [paddleocr](https://github.com/x3zvawq/paddleocr.js) and [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) into public/ocr at build time. See paddlejs-LICENSE.txt and onnxruntime-LICENSE.txt for MIT notices.
