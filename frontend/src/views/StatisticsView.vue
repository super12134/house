<template>
  <div>
    <h3>数据统计</h3>
    <p style="color: #999; margin-bottom: 20px;">当前统计月份: {{ currentMonth }}</p>

    <el-row :gutter="20">
      <el-col :span="8">
        <el-card shadow="hover">
          <div style="text-align: center;">
            <h4 style="color: #67c23a; margin: 0;">当月已收租金</h4>
            <p style="font-size: 28px; font-weight: bold; color: #67c23a; margin: 15px 0;">
              ¥{{ paidTotal }}
            </p>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <div style="text-align: center;">
            <h4 style="color: #f56c6c; margin: 0;">当月未收租金</h4>
            <p style="font-size: 28px; font-weight: bold; color: #f56c6c; margin: 15px 0;">
              ¥{{ unpaidTotal }}
            </p>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <div style="text-align: center;">
            <h4 style="color: #e6a23c; margin: 0;">待收租金</h4>
            <p style="font-size: 28px; font-weight: bold; color: #e6a23c; margin: 15px 0;">
              ¥{{ unpaidTotal }}
            </p>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card style="margin-top: 20px;">
      <template #header>
        <span>5日内待收租金列表</span>
      </template>
      <el-table :data="upcomingList" border stripe v-loading="loading">
        <el-table-column prop="door_number" label="门牌号" width="150" />
        <el-table-column prop="area" label="区域" width="120" />
        <el-table-column prop="rent_month" label="月份" width="120" />
        <el-table-column prop="amount" label="金额" width="120">
          <template #default="{ row }">
            ¥{{ row.amount }}
          </template>
        </el-table-column>
        <el-table-column label="收款状态" width="100">
          <template #default>
            <el-tag type="danger">未收</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="due_date" label="应缴日期" width="150" />
      </el-table>
      <div v-if="!loading && upcomingList.length === 0" style="text-align: center; padding: 30px; color: #999;">
        暂无待收租金记录
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { statisticsApi } from '../api/index'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const paidTotal = ref(0)
const unpaidTotal = ref(0)
const currentMonth = ref('')
const upcomingList = ref([])

async function fetchData() {
  loading.value = true
  try {
    const res = await statisticsApi.get()
    const data = res.data
    paidTotal.value = data.paidTotal.toLocaleString()
    unpaidTotal.value = data.unpaidTotal.toLocaleString()
    currentMonth.value = data.currentMonth
    upcomingList.value = data.upcomingList
  } catch (err) {
    ElMessage.error('获取统计数据失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>