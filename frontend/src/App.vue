<template>
  <div id="app">
    <el-container style="height: 100vh;">
      <el-header style="background: #409eff; color: white; display: flex; align-items: center; padding: 0 20px;">
        <h2 style="margin: 0;">房屋租赁管理系统</h2>
      </el-header>
      <el-container>
        <el-aside width="200px" style="background: #f5f7fa;">
          <el-menu :default-active="currentRoute" router style="height: 100%;">
            <el-menu-item index="/houses">
              <el-icon><HomeFilled /></el-icon>
              <span>房源管理</span>
            </el-menu-item>
            <el-menu-item index="/rent-records">
              <el-icon><Coin /></el-icon>
              <span>租金管理</span>
            </el-menu-item>
            <el-menu-item index="/statistics">
              <el-icon><DataAnalysis /></el-icon>
              <span>数据统计</span>
            </el-menu-item>
            <el-menu-item index="/logs">
              <el-icon><Document /></el-icon>
              <span>操作日志</span>
            </el-menu-item>
            <el-menu-item index="/schedule">
              <el-icon><AlarmClock /></el-icon>
              <span>日程提醒</span>
            </el-menu-item>
          </el-menu>
        </el-aside>
        <el-main>
          <router-view />
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { HomeFilled, Coin, DataAnalysis, Document, AlarmClock } from '@element-plus/icons-vue'

const route = useRoute()
const currentRoute = computed(() => route.path)
</script>

<style>
body {
  margin: 0;
  padding: 0;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
}
</style>