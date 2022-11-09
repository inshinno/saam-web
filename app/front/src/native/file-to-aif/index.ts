// eslint-disable-next-line @typescript-eslint/no-var-requires
const nodeAddon = require('./build/Release/fileToAif.node')

const fileToAif: (
  width: number, height: number, path: string, monochrome: boolean
) => ArrayBuffer = nodeAddon

export default fileToAif
