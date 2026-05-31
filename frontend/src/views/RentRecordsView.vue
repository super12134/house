<template>
  <div>
    <h3>租金管理</h3>

    <!-- 筛选栏 -->
    <el-form :inline="true" :model="filter">
      <el-form-item label="房源">
        <el-select v-model="filter.house_id" placeholder="选择房源" clearable filterable style="width: 200px;">
          <el-option
            v-for="h in houseList"
            :key="h.id"
            :label="h.door_number + ' - ' + h.area"
            :value="h.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="filter.status" placeholder="选择状态" clearable style="width: 120px;">
          <el-option label="已收" value="已收" />
          <el-option label="未收" value="未收" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetFilter">重置</el-button>
      </el-form-item>
      <el-form-item>
        <el-button type="success" @click="openAddDialog">新增租金记录</el-button>
      </el-form-item>
    </el-form>

    <!-- 表格 -->
    <el-table :data="tableData" border stripe v-loading="loading">
      <el-table-column prop="door_number" label="门牌号" width="130" />
      <el-table-column prop="area" label="区域" width="100" />
      <el-table-column prop="rent_month" label="月份" width="100" />
      <el-table-column prop="amount" label="金额" width="120">
        <template #default="{ row }">
          ¥{{ row.amount }}
        </template>
      </el-table-column>
      <el-table-column prop="status" label="收款状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === '已收' ? 'success' : 'danger'">{{ row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="创建时间" width="180" />
      <el-table-column label="操作" width="180">
        <template #default="{ row }">
          <el-button size="small" @click="openEditDialog(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <el-pagination
      v-model:current-page="page"
      v-model:page-size="pageSize"
      :page-sizes="[10, 20, 50]"
      :total="total"
      layout="total, sizes, prev, pager, next"
      style="margin-top: 20px;"
      @change="fetchData"
    />

    <!-- 新增/编辑 对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="450px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="选择房源" required>
          <el-select v-model="form.house_id" placeholder="选择房源" filterable style="width: 100%;">
            <el-option
              v-for="h in houseList"
              :key="h.id"
              :label="h.door_number + ' - ' + h.area"
              :value="h.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="月份" required>
          <el-date-picker
            v-model="form.rent_month"
            type="month"
            placeholder="选择月份"
            value-format="YYYY-MM"
            style="width: 100%;"
          />
        </el-form-item>
        <el-form-item label="金额" required>
          <el-input-number v-model="form.amount" :min="0" :precision="2" style="width: 100%;" />
        </el-form-item>
        <el-form-item label="收款状态">
          <el-select v-model="form.status" style="width: 100%;">
            <el-option label="未收" value="未收" />
            <el-option label="已收" value="已收" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { rentApi, houseApi } from '../api/index'
import { ElMessage, ElMessageBox } from 'element-plus'

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const houseList = ref([])

const filter = ref({
  house_id: '',
  status: ''
})

const dialogVisible = ref(false)
const dialogTitle = ref('')
const isEdit = ref(false)
const editId = ref(null)
const form = ref({
  house_id: '',
  rent_month: '',
  amount: 0,
  status: '未收'
})

async function fetchHouses() {
  try {
    const res = await houseApi.list({ pageSize: 999 })
    houseList.value = res.data.list
  } catch (err) {
    console.error('获取房源列表失败', err)
  }
}

async function fetchData() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      pageSize: pageSize.value
    }
    if (filter.value.house_id) params.house_id = filter.value.house_id
    if (filter.value.status) params.status = filter.value.status

    const res = await rentApi.list(params)
    tableData.value = res.data.list
    total.value = res.data.total
  } catch (err) {
    ElMessage.error('获取租金记录失败')
  } finally {
    loading.value = false
  }
}

function search() {
  page.value = 1
  fetchData()
}

function resetFilter() {
  filter.value = { house_id: '', status: '' }
  page.value = 1
  fetchData()
}

function openAddDialog() {
  isEdit.value = false
  editId.value = null
  dialogTitle.value = '新增租金记录'
  form.value = { house_id: '', rent_month: '', amount: 0, status: '未收' }
  dialogVisible.value = true
}

function openEditDialog(row) {
  isEdit.value = true
  editId.value = row.id
  dialogTitle.value = '编辑租金记录'
  form.value = {
    house_id: row.house_id,
    rent_month: row.rent_month,
    amount: row.amount,
    status: row.status
  }
  dialogVisible.value = true
}

async function submitForm() {
  if (!form.value.house_id || !form.value.rent_month) {
    ElMessage.warning('请填写必填项')
    return
  }
  try {
    if (isEdit.value) {
      await rentApi.update(editId.value, form.value)
      ElMessage.success('修改成功')
    } else {
      await rentApi.create(form.value)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    fetchData()
  } catch (err) {
    ElMessage.error(err.response?.data?.message || '操作失败')
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm('确定删除该租金记录吗？', '确认删除')
    await rentApi.delete(row.id)
    ElMessage.success('删除成功')
    fetchData()
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

onMounted(() => {
  fetchHouses()
  fetchData()
})
</script>