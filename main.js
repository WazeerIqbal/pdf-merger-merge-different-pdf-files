const express = require('express')
const multer = require('multer')
const path = require('path')
const fs = require('fs/promises')
const os = require('os')
const { mergePdfs } = require('./merge')

const app = express()
const port = process.env.PORT || 3000

const MAX_FILES = 20 // maximum number of PDFs per merge
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB per file

const upload = multer({
  dest: path.join(os.tmpdir(), 'pdf-uploads'),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
  fileFilter: (req, file, cb) => {
    const isPdf =
      file.mimetype === 'application/pdf' ||
      path.extname(file.originalname).toLowerCase() === '.pdf'
    cb(null, isPdf)
  }
}).array('pdfs', MAX_FILES)

app.use('/static', express.static(path.join(__dirname, 'public')))

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'templates', 'index.html'))
})

// Delete the uploaded temp files
const cleanUp = (files = []) =>
  Promise.all(files.map(file => fs.rm(file.path, { force: true })))

app.post('/merge', (req, res) => {
  upload(req, res, async (uploadError) => {
    try {
      if (uploadError) {
        return res
          .status(400)
          .send(`Upload failed. Choose up to ${MAX_FILES} PDFs, each 10 MB or smaller.`)
      }
      if (!req.files || req.files.length < 2) {
        return res.status(400).send('Please choose at least 2 PDF files.')
      }

      const pdf = await mergePdfs(req.files.map(f => f.path))
      res.attachment('merged.pdf')
      res.send(Buffer.from(pdf))
    } catch (error) {
      console.error(error)
      res
        .status(500)
        .send('Could not merge these files. Check that all are valid PDFs without a password.')
    } finally {
      await cleanUp(req.files).catch(console.error)
    }
  })
})

app.listen(port, () => {
  console.log(`App running at http://localhost:${port}`)
})