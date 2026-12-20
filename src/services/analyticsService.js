import api from './api'

async function fetchAnalyticsSummary(dateRange) {
    const response = await api.get('/analytics/summary', { params: dateRange })
    return response.data
}

export {
    fetchAnalyticsSummary
}
