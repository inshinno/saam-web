const makeSaver = (
  generateBlob: () => Blob, fileName: string
) => (): string => {
  const blob = generateBlob()

  const eleLink = document.createElement('a')
  eleLink.download = fileName
  eleLink.style.display = 'none'
  eleLink.href = URL.createObjectURL(blob)

  document.body.appendChild(eleLink)
  eleLink.click()
  document.body.removeChild(eleLink)

  return `Downloaded ${fileName} (${blob.size.toLocaleString()} bytes)`
}

export { makeSaver }
