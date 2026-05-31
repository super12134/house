<template>
  <div>
    <h2 style="margin-bottom: 20px;">📅 日程提醒</h2>

    <el-alert
      title="自动展示未来5天内即将发生的事件"
      type="info"
      show-icon
      :closable="false"
      style="margin-bottom: 20px;"
    />

    <div v-if="loading" style="text-align: center; padding: 40px;">
      <el-icon class="is-loading" :size="32"><Loading /></el-icon>
      <p>加载中...</p>
    </div>

    <template v-else>
      <!-- 即将入住 -->
      <el-card shadow="hover" style="margin-bottom: 20px;">
        <template #header>
          <div style="display: flex; align-items: center; gap: 8px;">
            <el-icon color="#67c23a"><CircleCheckFilled /></el-icon>
            <span style="font-weight: bold; font-size: 16px;">即将入住 ({{ checkinList.length }})</span>
          </div>
        </template>

        <el-empty v-if="checkinList.length === 0" description="未来5天暂无入住安排" />

        <el-table v-else :data="checkinList" stripe style="width: 100%;">
          <el-table-column prop="door_number" label="门牌号" width="120" />
          <el-table-column prop="type" label="类型" width="100" />
          <el-table-column prop="area" label="区域" width="120" />
          <el-table-column prop="checkin_date" label="入住日期" width="140">
            <template #default="{ row }">
              <el-tag :type="getDateTagType(row.checkin_date)">{{ row.checkin_date }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="距今天数" width="120">
            <template #default="{ row }">
              <span>{{ daysUntil(row.checkin_date) }} 天</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120">
            <template #default="{ row }">
              <el-button type="primary" link @click="goToHouse(row.id)">查看详情</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <!-- 即将退租 -->
      <el-card shadow="hover">
        <template #header>
          <div style="display: flex; align-items: center; gap: 8px;">
            <el-icon color="#e6a23c"><WarningFilled /></el-icon>
            <span style="font-weight: bold; font-size: 16px;">即将退租 ({{ checkoutList.length }})</span>
          </div>
        </template>

        <el-empty v-if="checkoutList.length === 0" description="未来5天暂无退租安排" />

        <el-table v-else :data="checkoutList" stripe style="width: 100%;">
          <el-table-column prop="door_number" label="门牌号" width="120" />
          <el-table-column prop="type" label="类型" width="100" />
          <el-table-column prop="area" label="区域" width="120" />
          <el-table-column prop="checkout_date" label="退租日期" width="140">
            <template #default="{ row }">
              <el-tag :type="getDateTagType(row.checkout_date, true)">{{ row.checkout_date }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="距今天数" width="120">
            <template #default="{ row }">
              <span>{{ daysUntil(row.checkout_date) }} 天</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120">
            <template #default="{ row }">
              <el-button type="primary" link @click="goToHouse(row.id)">查看详情</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Loading, CircleCheckFilled, WarningFilled } from '@element-plus/icons-vue'

const router = useRouter()
const loading = ref(true)
const checkinList = ref([])
const checkoutList = ref([])

function daysUntil(dateStr) {
  if (!dateStr) return '-'
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr)
  target.setHours(0, 0, 0, 0)
  const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24))
  return diff
}

function getDateTagType(dateStr, isCheckout = false) {
  if (!dateStr) return 'info'
  const days = daysUntil(dateStr)
  if (days < 0) return 'danger'
  if (days <= 1) return 'danger'
  if (days <= 3) return 'warning'
  return isCheckout ? 'warning' : 'success'
}

function goToHouse(id) {
  router.push('/houses')
}

async function fetchUpcomingEvents() {
  try {
    const response = await fetch('/api/houses/actions/upcoming-events')
    const data = await response.json()
    checkinList.value = data.checkin || []
    checkoutList.value = data.checkout || []
  } catch (err) {
    console.error('获取日程提醒失败:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchUpcomingEvents()
})
</script>