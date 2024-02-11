// @ts-expect-error no type declaration
// eslint-disable-next-line import/no-webpack-loader-syntax
import html from 'raw-loader!./index.txt'

export default html as string
