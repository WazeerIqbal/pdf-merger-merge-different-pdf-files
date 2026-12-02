// Merges any number of PDF files, in the order of the given paths.
const mergePdfs = async (paths) => {
  // pdf-merger-js is an ES module, so it is loaded with a dynamic import
  const { default: PDFMerger } = await import('pdf-merger-js')
  const merger = new PDFMerger() // a new merger for every request

  for (const p of paths) {
    await merger.add(p)
  }

  return merger.saveAsBuffer()
}

module.exports = { mergePdfs }