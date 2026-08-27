import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import { isDev } from '@/utils'

// Routes reflect list
const routesReflectList = [
	'Overview',
	'Email Marketing',
	'template',
	'Send API',
	'Contacts',
	'Sequences',
	'Leads',
	'Enrichment',
	'MailDomain',
	'MailBoxes',
	'SMTP',
	'Logs',
	'Settings',
	'Automation',
	'Video Outreach',
]

// Import routes from modules
const modules = import.meta.webpackContext('./modules', {
	// Whether to search for subdirectories
	recursive: false,
	// Match module files with or without the bundler's leading './' prefix,
	// excluding dotted names such as *.test.ts.
	regExp: /^(\.\/)?[^.]+\.ts$/,
})

// Module routes
export let menuList: RouteRecordRaw[] = []

// Iterate through the module list to generate module routes
for (const path of modules.keys()) {
	// Bundlers do not always tag context modules as '[object Module]', so
	// detect a route module by its default export instead.
	const mod = modules(path) as { default?: RouteRecordRaw }
	if (mod && mod.default && typeof mod.default.path === 'string') {
		menuList.push(mod.default)
	}
}

// Sort module routes. Entries in routesReflectList without a matching module
// would otherwise leave holes in the array, which breaks route resolution.
menuList = menuList
	.reduce((p: RouteRecordRaw[], v: RouteRecordRaw) => {
		const routeIndex = routesReflectList.findIndex(item => item == v.meta!.title)
		p[routeIndex] = v
		return p
	}, [] as RouteRecordRaw[])
	.filter(Boolean)

const otherArray: RouteRecordRaw[] = []

if (isDev) {
	otherArray.push({
		path: '/test',
		name: 'Test',
		component: () => import('@/views/test/index.vue'),
	})
}

export const routes: RouteRecordRaw[] = [
	{
		path: '/login',
		name: 'Login',
		component: () => import('@/views/login/index.vue'),
	},
	{
		path: '/',
		redirect: '/overview',
	},
	...menuList,
	...otherArray,
]

const router = createRouter({
	history: createWebHistory('/'),
	routes,
	strict: false,
	scrollBehavior: () => ({ left: 0, top: 0 }),
})

export default router
