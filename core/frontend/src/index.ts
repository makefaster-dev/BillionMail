import { createApp } from 'vue'
import i18n from '@/i18n'
import pinia from '@/store'
import router from '@/router'
import App from '@/App.vue'

import '@unocss/reset/normalize.css'
import '@/styles/uno.css'
import '@/styles/index.scss'

const app = createApp(App)

app.use(i18n)
app.use(pinia)
app.use(router)

// Keep the static boot shell on screen until the first route (including its
// async component) is ready, so mounting never blanks the page.
router.isReady().then(() => {
	app.mount('#root')
})

export { app }
