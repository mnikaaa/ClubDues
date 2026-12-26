import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import ClubListView from '../views/ClubListView.vue'
import ClubDetailView from '../views/ClubDetailView.vue'
import MyPaymentsView from '../views/MyPaymentsView.vue'
import CreateClubView from '../views/CreateClubView.vue'
import DashboardView from '../views/DashboardView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import NotFoundView from '../views/NotFoundView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    guestOnly?: boolean
    role?: 'MEMBER' | 'TREASURER'
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/clubs' },
    { path: '/clubs', name: 'clubs', component: ClubListView, meta: { requiresAuth: true } },
    {
      path: '/clubs/new',
      name: 'club-new',
      component: CreateClubView,
      meta: { requiresAuth: true, role: 'TREASURER' },
    },
    {
      path: '/clubs/:id/edit',
      name: 'club-edit',
      component: CreateClubView,
      meta: { requiresAuth: true, role: 'TREASURER' },
    },
    {
      path: '/clubs/:id',
      name: 'club-detail',
      component: ClubDetailView,
      meta: { requiresAuth: true },
    },
    {
      path: '/my-payments',
      name: 'my-payments',
      component: MyPaymentsView,
      meta: { requiresAuth: true, role: 'MEMBER' },
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: DashboardView,
      meta: { requiresAuth: true, role: 'TREASURER' },
    },
    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: RegisterView, meta: { guestOnly: true } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isLoggedIn) {
    return { name: auth.isTreasurer ? 'dashboard' : 'clubs' }
  }
  if (to.meta.role && auth.user?.role !== to.meta.role) {
    return { name: auth.isTreasurer ? 'dashboard' : 'clubs' }
  }
})

export default router
