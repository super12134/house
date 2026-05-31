import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

// 房源相关 API
export const houseApi = {
  list(params) {
    return api.get('/houses', { params })
  },
  getById(id) {
    return api.get(`/houses/${id}`)
  },
  create(data) {
    return api.post('/houses', data)
  },
  update(id, data) {
    return api.put(`/houses/${id}`, data)
  },
  delete(id) {
    return api.delete(`/houses/${id}`)
  },
  getUpcomingEvents() {
    return api.get('/houses/actions/upcoming-events')
  }
}

// 租金记录相关 API
export const rentApi = {
  list(params) {
    return api.get('/rent-records', { params })
  },
  create(data) {
    return api.post('/rent-records', data)
  },
  update(id, data) {
    return api.put(`/rent-records/${id}`, data)
  },
  delete(id) {
    return api.delete(`/rent-records/${id}`)
  }
}

// 统计相关 API
export const statisticsApi = {
  get() {
    return api.get('/statistics')
  }
}

// 操作日志相关 API
export const logApi = {
  list(params) {
    return api.get('/logs', { params })
  }
}

export default api