const routes = [
  {
    path: '/',
    component: () => import('../pages/AccountingPage.vue')
  },
  {
    path: '/accounting',
    component: () => import('../pages/AccountingPage.vue')
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('../pages/AccountingPage.vue')
  }
]

export default routes