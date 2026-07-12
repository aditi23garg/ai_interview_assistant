import io
from fastapi import UploadFile
import PyPDF2
from docx import Document as DocxDocument

class DocumentParser:
    @staticmethod
    async def extract_text(file: UploadFile) -> str:
        if not file or not file.filename:
            return ""

        content = await file.read()
        file_ext = file.filename.split('.')[-1].lower()
        
        text = ""
        try:
            if file_ext == 'pdf':
                reader = PyPDF2.PdfReader(io.BytesIO(content))
                text = " ".join([page.extract_text() for page in reader.pages if page.extract_text()])
            elif file_ext in ['doc', 'docx']:
                doc = DocxDocument(io.BytesIO(content))
                text = " ".join([paragraph.text for paragraph in doc.paragraphs])
            else:
                text = content.decode('utf-8', errors='ignore')
        except Exception as e:
            text = f"Error extracting text from {file.filename}: {str(e)}"
            
        return text
