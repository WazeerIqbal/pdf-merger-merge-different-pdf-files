// const express = require('express')
// const app = express()
// const port = 3000
// const path = require("path")
// const multer  = require('multer')
// const upload = multer({ dest: 'uploads/' })
// const {mergerPdfs} = require("./merge")
// app.use('/static', express.static('public'))    


// app.get('/', (req, res) => {
//     res.sendFile(path.join(__dirname, 'templates/index.html'));
// })

// //To post this file we use multer. What is multer? Multer will help to upload a file in Node JS " First install multer ' npm install multer"

// app.post('/merge', upload.array('pdfs',2), async (req, res, next)=>{
//     let d = await mergerPdfs(path.join(__dirname, req.files[0].path), path.join(__dirname, req.files[1].path))
//     res.redirect(`http://localhost:3000/static/${d}.pdf`)

//     // console.log(req.files)
//     // res.send({data:req.files})
    
//   })
// //Now we need a NODE JS utility so can can merge files
// app.listen(port, () => {
//   console.log(`Example app listening on port http://localhost:${port}`)
// })

const express = require('express')
const multer = require('multer')
const path = require('path')
const fs = require('fs/promises')
const os = require('os')
const { mergePdfs } = require('./merge')

const app = express()
const port = process.env.PORT || 3000

const upload = multer({
  dest: path.join(os.tmpdir(), 'pdf-uploads'),
  limits: { fileSize: 10 * 1024 * 1024, files: 2 } // 10 MB per file
}).array('pdfs', 2)

app.use('/static', express.static(path.join(__dirname, 'public')))

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'templates', 'index.html'))
})

// Delete the uploaded files
const cleanUp = (files = []) =>
  Promise.all(files.map(file => fs.rm(file.path, { force: true })))

app.post('/merge', (req, res) => {
  upload(req, res, async (uploadError) => {
    try {
      if (uploadError) {
        return res.status(400).send('Upload failed. Choose exactly 2 PDFs, each 10 MB or smaller.')
      }
      if (!req.files || req.files.length !== 2) {
        return res.status(400).send('Please choose exactly 2 PDF files.')
      }
      const pdf = await mergePdfs(req.files[0].path, req.files[1].path)
      res.attachment('merged.pdf')
      res.send(Buffer.from(pdf))
    } catch (error) {
      console.error(error)
      res.status(500).send('Could not merge these files. Check that both are valid PDFs without a password.')
    } finally {
      await cleanUp(req.files).catch(console.error)
    }
  })
})

app.listen(port, () => {
  console.log(`App running at http://localhost:${port}`)
})
