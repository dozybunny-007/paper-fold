import { fibrePixels } from './fibrePixels.js'
const pixels = fibrePixels()
self.postMessage(pixels, [pixels.buffer])
