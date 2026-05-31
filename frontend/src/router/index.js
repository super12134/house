import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/houses'
  },
  {
    path: '/houses',
    name: 'Houses',
    component: () => import('../views/HousesView.vue')
  },
  {
    path: '/rent-records',
    name: 'RentRecords',
    component: () => import('../views/RentRecordsView.vue')
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: () => import('../views/StatisticsView.vue')
  },
  {
    path: '/logs',
    name: 'Logs',
    component: () => import('../views/LogsView.vue')
  },
  {
    path: '/schedule',
    name: 'Schedule',
    component: () => import('../views/ScheduleView.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router