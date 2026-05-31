<template>
  <div>
    <h3>房源管理</h3>

    <!-- 筛选栏 -->
    <el-form :inline="true">
      <el-form-item label="楼栋">
        <el-radio-group v-model="activeBuilding" @change="onBuildingChange">
          <el-radio-button value="A">A栋（电梯楼）</el-radio-button>
          <el-radio-button value="B">B栋（步梯楼）</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="状态筛选">
        <el-select v-model="filterStatus" placeholder="全部状态" clearable style="width: 130px;" @change="onFilterChange">
          <el-option label="未租" value="未租" />
          <el-option label="已租" value="已租" />
          <el-option label="待出租" value="待出租" />
          <el-option label="已预定" value="已预定" />
          <el-option label="整租" value="整租" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="fetchData">刷新</el-button>
        <el-button type="success" @click="openAddDialog">新增房源</el-button>
      </el-form-item>
    </el-form>

    <!-- 图例 -->
    <div style="margin-bottom: 16px; display: flex; gap: 20px; align-items: center;">
      <span style="font-size: 14px; color: #666;">图例：</span>
      <span style="display: flex; align-items: center; gap: 6px;">
        <span style="width: 20px; height: 20px; border: 1px solid #d9d9d9; border-radius: 4px; background: #fff; display: inline-block;"></span>
        未出租
      </span>
      <span style="display: flex; align-items: center; gap: 6px;">
        <span style="width: 20px; height: 20px; border: 1px solid #e6a23c; border-radius: 4px; background: #fdf6ec; display: inline-block;"></span>
        已预定
      </span>
      <span style="display: flex; align-items: center; gap: 6px;">
        <span style="width: 20px; height: 20px; border: 1px solid #67c23a; border-radius: 4px; background: #f0f9eb; display: inline-block;"></span>
        已出租
      </span>
    </div>

    <!-- 楼栋楼层布局 -->
    <div class="building-layout" v-loading="loading">
      <!-- 楼层号列 -->
      <div class="floor-numbers">
        <div class="floor-header">楼层</div>
        <div v-for="floor in 8" :key="floor" class="floor-label">{{ floor }}F</div>
      </div>

      <!-- 房间网格 -->
      <div class="floor-grid">
        <div class="floor-header" style="padding-left: 10px;">
          房间号
          <span style="margin-left: 12px; font-weight: normal; font-size: 13px; color: #999;">
            点击房间可编辑
          </span>
        </div>
        <div v-for="floor in 8" :key="floor" class="floor-row">
          <div
            v-for="room in 5"
            :key="`${floor}-${room}`"
            class="room-card"
            :class="getRoomClass(getRoomByFloorAndIndex(floor, room))"
            @click="handleRoomClick(getRoomByFloorAndIndex(floor, room))"
          >
            <div class="room-number">{{ getRoomNumber(floor, room) }}</div>
            <div class="room-status" v-if="getRoomByFloorAndIndex(floor, room)">
              {{ getRoomByFloorAndIndex(floor, room).status }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <el-empty v-if="!loading && buildingRooms.length === 0" description="暂无房源数据" />

    <!-- 统计信息 -->
    <div style="margin-top: 20px; font-size: 14px; color: #666;">
      共 <strong>{{ buildingRooms.length }}</strong> 间，
      未出租 <strong style="color: #909399;">{{ rentStatusCounts.unrented }}</strong> 间，
      已预定 <strong style="color: #e6a23c;">{{ rentStatusCounts.booked }}</strong> 间，
      已出租 <strong style="color: #67c23a;">{{ rentStatusCounts.rented }}</strong> 间
    </div>

    <!-- 新增/编辑 对话框（复用原有逻辑） -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="450px">
      <el-form :model="form" label-width="80px">
        <!-- 新增模式 -->
        <template v-if="!isEdit">
          <el-form-item label="楼栋" required>
            <el-select v-model="form.building" style="width: 100%;" @change="onAddFormChange">
              <el-option label="A栋（电梯楼）" value="A" />
              <el-option label="B栋（步梯楼）" value="B" />
            </el-select>
          </el-form-item>
          <el-form-item label="楼层" required>
            <el-select v-model="form.floor" style="width: 100%;" @change="onAddFormChange">
              <el-option v-for="n in 8" :key="n" :label="n + '层'" :value="n" />
            </el-select>
          </el-form-item>
          <el-form-item label="房间号" required>
            <el-select v-model="form.roomNo" style="width: 100%;" @change="onAddFormChange">
              <el-option v-for="n in 5" :key="n" :label="'0' + n + '室'" :value="n" />
            </el-select>
          </el-form-item>
          <el-form-item label="门牌号">
            <el-input :model-value="form.door_number" disabled />
          </el-form-item>
          <el-form-item label="类型">
            <el-input :model-value="form.type" disabled />
          </el-form-item>
        </template>
        <!-- 编辑模式 -->
        <template v-else>
          <el-form-item label="门牌号" required>
            <el-input v-model="form.door_number" placeholder="如: A-1-01" />
          </el-form-item>
          <el-form-item label="类型" required>
            <el-select v-model="form.type" style="width: 100%;">
              <el-option label="电梯楼" value="电梯楼" />
              <el-option label="步梯楼" value="步梯楼" />
            </el-select>
          </el-form-item>
          <el-form-item label="区域" required>
            <el-input v-model="form.area" placeholder="如: 清城区" />
          </el-form-item>
        </template>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 100%;">
            <el-option label="未租" value="未租" />
            <el-option label="已租" value="已租" />
            <el-option label="待出租" value="待出租" />
            <el-option label="已预定" value="已预定" />
            <el-option label="整租" value="整租" />
          </el-select>
        </el-form-item>
        <el-form-item label="入住时间">
          <el-date-picker
            v-model="form.checkin_date"
            type="date"
            placeholder="选择入住日期"
            style="width: 100%;"
            value-format="YYYY-MM-DD"
            :disabled="isNoDateStatus"
          />
          <div v-if="isNoDateStatus" style="font-size: 12px; color: #909399; margin-top: 4px;">仅已预定/已租房间可设置入住日期</div>
        </el-form-item>
        <el-form-item label="退租时间">
          <el-date-picker
            v-model="form.checkout_date"
            type="date"
            placeholder="选择退租日期"
            style="width: 100%;"
            value-format="YYYY-MM-DD"
            :disabled="isNoDateStatus"
          />
          <div v-if="isNoDateStatus" style="font-size: 12px; color: #909399; margin-top: 4px;">仅已预定/已租房间可设置退租日期</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button v-if="isEdit" type="danger" @click="handleDelete">删除</el-button>
        <el-button type="primary" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { houseApi } from '../api/index'
import { ElMessage, ElMessageBox } from 'element-plus'

const allHouses = ref([])
const loading = ref(false)
const activeBuilding = ref('A')
const filterStatus = ref('')

const dialogVisible = ref(false)
const dialogTitle = ref('')
const isEdit = ref(false)
const editId = ref(null)
const form = ref({
  door_number: '',
  type: '',
  area: '',
  building: '',
  floor: null,
  roomNo: null,
  status: '未租',
  checkin_date: null,
  checkout_date: null
})

// 获取当前楼栋前缀
const currentBuildingPrefix = computed(() => activeBuilding.value)

// 当前楼栋的类型
const currentBuildingType = computed(() => {
  return activeBuilding.value === 'A' ? '电梯楼' : '步梯楼'
})

// 当前楼栋的房源（按筛选过滤）
const buildingRooms = computed(() => {
  const prefix = currentBuildingPrefix.value
  let rooms = allHouses.value.filter(h => h.door_number.startsWith(prefix + '-'))
  if (filterStatus.value) {
    rooms = rooms.filter(h => h.status === filterStatus.value)
  }
  return rooms
})

// 判断当前状态是否为不允许设置日期的状态
const isNoDateStatus = computed(() => {
  return ['未租', '待出租'].includes(form.value.status)
})

// 统计各状态数量
const rentStatusCounts = computed(() => {
  const unrentedStatuses = ['未租', '待出租']
  const rentedStatuses = ['已租', '整租']
  const bookedStatuses = ['已预定']

  let unrented = 0, rented = 0, booked = 0
  for (const h of buildingRooms.value) {
    if (unrentedStatuses.includes(h.status)) unrented++
    else if (rentedStatuses.includes(h.status)) rented++
    else if (bookedStatuses.includes(h.status)) booked++
  }
  return { unrented, rented, booked }
})

// 根据楼层和房间序号获取房源
function getRoomByFloorAndIndex(floor, index) {
  const roomStr = String(index).padStart(2, '0')
  const doorNumber = `${currentBuildingPrefix.value}-${floor}-${roomStr}`
  return buildingRooms.value.find(h => h.door_number === doorNumber) || null
}

// 生成房间号显示
function getRoomNumber(floor, index) {
  return String(index).padStart(2, '0')
}

// 获取房间卡片的样式类
function getRoomClass(room) {
  if (!room) return 'room-empty'
  const status = room.status
  if (status === '未租' || status === '待出租') return 'room-unrented'
  if (status === '已预定') return 'room-booked'
  if (status === '已租' || status === '整租') return 'room-rented'
  return ''
}

// 点击房间
function handleRoomClick(room) {
  if (!room) return
  openEditDialog(room)
}

async function fetchData() {
  loading.value = true
  try {
    const res = await houseApi.list({ page: 1, pageSize: 200 })
    allHouses.value = res.data.list
  } catch (err) {
    ElMessage.error('获取房源列表失败')
  } finally {
    loading.value = false
  }
}

function onBuildingChange() {
  filterStatus.value = ''
}

function onFilterChange() {
  // computed 自动重新计算
}

// 新增表单联动
const addFormBuildingMap = {
  'A': { building: 'A', type: '电梯楼' },
  'B': { building: 'B', type: '步梯楼' }
}

function onAddFormChange() {
  const mapping = addFormBuildingMap[form.value.building]
  if (mapping && form.value.floor != null && form.value.roomNo != null) {
    const roomStr = String(form.value.roomNo).padStart(2, '0')
    form.value.door_number = `${mapping.building}-${form.value.floor}-${roomStr}`
    form.value.type = mapping.type
    form.value.area = '清城区'
  }
}

function openAddDialog() {
  isEdit.value = false
  editId.value = null
  dialogTitle.value = '新增房源'
  form.value = {
    door_number: '',
    type: '',
    area: '',
    building: activeBuilding.value,
    floor: null,
    roomNo: null,
    status: '未租',
    checkin_date: null,
    checkout_date: null
  }
  dialogVisible.value = true
}

function openEditDialog(row) {
  isEdit.value = true
  editId.value = row.id
  dialogTitle.value = `编辑房源 - ${row.door_number}`
  form.value = {
    door_number: row.door_number,
    type: row.type,
    area: row.area,
    building: '',
    floor: null,
    roomNo: null,
    status: row.status,
    checkin_date: row.checkin_date || null,
    checkout_date: row.checkout_date || null
  }
  dialogVisible.value = true
}

async function submitForm() {
  if (isEdit.value) {
    if (!form.value.door_number || !form.value.type || !form.value.area) {
      ElMessage.warning('请填写必填项')
      return
    }
    try {
      await houseApi.update(editId.value, {
        door_number: form.value.door_number,
        type: form.value.type,
        area: form.value.area,
        status: form.value.status,
        checkin_date: form.value.checkin_date || null,
        checkout_date: form.value.checkout_date || null
      })
      ElMessage.success('修改成功')
      dialogVisible.value = false
      fetchData()
    } catch (err) {
      ElMessage.error(err.response?.data?.message || '修改失败')
    }
  } else {
    if (!form.value.door_number) {
      ElMessage.warning('请完整选择楼栋、楼层和房间号')
      return
    }
    try {
      await houseApi.create({
        door_number: form.value.door_number,
        type: form.value.type,
        area: form.value.area || '清城区',
        status: form.value.status,
        checkin_date: form.value.checkin_date || null,
        checkout_date: form.value.checkout_date || null
      })
      ElMessage.success('新增成功')
      dialogVisible.value = false
      fetchData()
    } catch (err) {
      ElMessage.error(err.response?.data?.message || '新增失败')
    }
  }
}

async function handleDelete() {
  try {
    await ElMessageBox.confirm(`确定要删除房源 "${form.value.door_number}" 吗？此操作将同时删除关联的租金记录，且不可恢复。`, '确认删除', {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await houseApi.delete(editId.value)
    ElMessage.success('删除成功')
    dialogVisible.value = false
    fetchData()
  } catch (err) {
    // 用户取消则不处理
    if (err?.code !== 'ERR_CANCEL') {
      ElMessage.error(err.response?.data?.message || '删除失败')
    }
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.building-layout {
  display: flex;
  gap: 0;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
  background: #fafafa;
}

.floor-numbers {
  display: flex;
  flex-direction: column;
  border-right: 1px solid #e4e7ed;
  min-width: 60px;
  background: #f5f7fa;
}

.floor-header {
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
  color: #303133;
  border-bottom: 1px solid #e4e7ed;
  background: #ecf5ff;
}

.floor-label {
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: bold;
  color: #606266;
  border-bottom: 1px solid #e4e7ed;
}

.floor-label:last-child {
  border-bottom: none;
}

.floor-grid {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.floor-row {
  display: flex;
  height: 72px;
  border-bottom: 1px solid #e4e7ed;
}

.floor-row:last-child {
  border-bottom: none;
}

.room-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-right: 1px solid #e4e7ed;
  transition: all 0.2s ease;
  position: relative;
  user-select: none;
}

.room-card:last-child {
  border-right: none;
}

.room-card:hover {
  transform: scale(1.05);
  z-index: 1;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

/* 未出租：白色 */
.room-unrented {
  background: #ffffff;
  border-bottom: 2px solid transparent;
}

.room-unrented:hover {
  background: #f0f9eb;
  border-bottom: 2px solid #67c23a;
}

/* 已预定：黄色 */
.room-booked {
  background: #fdf6ec;
  border-bottom: 2px solid #e6a23c;
}

.room-booked:hover {
  background: #faecd8;
}

/* 已出租：绿色 */
.room-rented {
  background: #f0f9eb;
  border-bottom: 2px solid #67c23a;
}

.room-rented:hover {
  background: #d9edc9;
}

/* 空房间 */
.room-empty {
  background: #f5f5f5;
  cursor: default;
  opacity: 0.4;
}

.room-empty:hover {
  transform: none;
  box-shadow: none;
}

.room-number {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  line-height: 1.2;
}

.room-status {
  font-size: 11px;
  color: #909399;
  margin-top: 2px;
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.7);
}

.room-rented .room-status {
  color: #67c23a;
}

.room-booked .room-status {
  color: #e6a23c;
}

/* 响应式：小屏幕时压缩 */
@media (max-width: 768px) {
  .room-number {
    font-size: 14px;
  }
  .room-status {
    font-size: 10px;
  }
  .floor-label {
    height: 60px;
    font-size: 12px;
  }
  .floor-row {
    height: 60px;
  }
}
</style>
