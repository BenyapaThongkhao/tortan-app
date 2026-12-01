<template>
  <q-page class="q-pa-md bg-grey-1">
    <!-- ส่วนหัวและตัวกรองหลัก -->
    <q-card flat bordered class="q-mb-md">
      <q-card-section class="row items-center justify-between q-pb-sm">
        <div>
          <div class="text-h6 text-weight-bold">หน้าฝ่ายบัญชี — สรุปงานและวันทำงาน</div>
          <div class="text-caption text-grey-7">
            เลือกเดือนและชื่อคนขับรถ/พนักงานเพื่อดูรายการและนับจำนวนวันทำงานอัตโนมัติ
          </div>
        </div>
        <q-btn
          color="primary"
          icon="refresh"
          label="รีเฟรชข้อมูล"
          :loading="loading"
          @click="fetchSheetData"
        />
      </q-card-section>

      <q-separator />

      <q-card-section class="row q-col-gutter-md">
        <!-- เลือกเดือน (ชื่อแท็บใน Google Sheets) -->
        <div class="col-12 col-sm-4">
          <q-select
            v-model="selectedSheet"
            :options="monthOptions"
            label="1. เลือกเดือน (แท็บชีท)"
            outlined
            dense
            emit-value
            map-options
            @update:model-value="fetchSheetData"
          />
        </div>

        <!-- เลือกคนขับรถ / พนักงาน -->
        <div class="col-12 col-sm-4">
          <q-select
            v-model="selectedStaff"
            :options="staffOptions"
            label="2. เลือกคนขับรถ / พนักงาน (เช่น สมศรี)"
            outlined
            dense
            clearable
            use-input
            input-debounce="0"
            @filter="filterStaff"
          />
        </div>

        <!-- เลือกช่องทางการชำระเงิน -->
        <div class="col-12 col-sm-4">
          <q-select
            v-model="selectedPayment"
            :options="paymentOptions"
            label="3. กรองการชำระเงิน"
            outlined
            dense
            clearable
          />
        </div>
      </q-card-section>
    </q-card>

    <!-- การ์ดสรุปตัวเลขสำคัญ -->
    <div class="row q-col-gutter-md q-mb-md">
      <div class="col-12 col-sm-4">
        <q-card flat bordered class="bg-blue-50">
          <q-card-section>
            <div class="text-subtitle2 text-blue-9">จำนวนวันทำงาน (ไม่ซ้ำวัน)</div>
            <div class="text-h4 text-weight-bold text-blue-10 q-mt-xs">
              {{ workingDaysCount }} <span class="text-subtitle1">วัน</span>
            </div>
            <div class="text-caption text-blue-8 q-mt-xs">
              {{ selectedStaff ? `ผู้ที่เลือก: ${selectedStaff}` : 'นับจากทุกแถวในเดือนที่เลือก' }}
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-sm-4">
        <q-card flat bordered class="bg-teal-50">
          <q-card-section>
            <div class="text-subtitle2 text-teal-9">จำนวนรายการงาน</div>
            <div class="text-h4 text-weight-bold text-teal-10 q-mt-xs">
              {{ filteredRows.length }} <span class="text-subtitle1">งาน</span>
            </div>
            <div class="text-caption text-teal-8 q-mt-xs">
              แท็บที่กำลังดู: {{ currentSheetTitle || '-' }}
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-sm-4">
        <q-card flat bordered class="bg-amber-50">
          <q-card-section>
            <div class="text-subtitle2 text-amber-9">ยอดรวมราคาที่กรองได้</div>
            <div class="text-h4 text-weight-bold text-amber-10 q-mt-xs">
              {{ formatCurrency(totalAmount) }} <span class="text-subtitle1">บาท</span>
            </div>
            <div class="text-caption text-amber-8 q-mt-xs">รวมเฉพาะรายการที่แสดงในตารางด้านล่าง</div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- รายการวันที่ลงงานแบบละเอียด -->
    <q-card flat bordered class="q-mb-md" v-if="uniqueWorkDates.length > 0">
      <q-card-section class="q-py-sm">
        <div class="text-subtitle2 text-weight-bold q-mb-xs">
          วันที่ลงงานที่นับได้ ({{ uniqueWorkDates.length }} วัน):
        </div>
        <div class="row q-gutter-xs">
          <q-chip
            v-for="d in uniqueWorkDates"
            :key="d"
            color="primary"
            text-color="white"
            dense
            icon="event"
          >
            {{ d }}
          </q-chip>
        </div>
      </q-card-section>
    </q-card>

    <!-- ตารางรายการงาน -->
    <q-card flat bordered>
      <q-table
        :rows="filteredRows"
        :columns="columns"
        row-key="__index"
        :loading="loading"
        flat
        bordered
        :rows-per-page-options="[10, 25, 50, 0]"
      >
        <template v-slot:body-cell-ราคา="props">
          <q-td :props="props" class="text-right text-weight-bold">
            {{ formatCurrency(props.row['ราคา']) }}
          </q-td>
        </template>

        <template v-slot:body-cell-การชำระเงิน="props">
          <q-td :props="props">
            <q-badge
              :color="getPaymentColor(props.row['การชำระเงิน'])"
              :label="props.row['การชำระเงิน'] || 'ไม่ระบุ'"
            />
          </q-td>
        </template>
      </q-table>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useQuasar } from 'quasar'

const $q = useQuasar()

// เปลี่ยนเป็น URL Web App (/exec) ของ Google Apps Script ที่ Deploy แล้ว
const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec'

// ปรับรายชื่อแท็บเดือนให้ตรงกับใน Google Sheets ของคุณ
const monthOptions = ref([
  { label: 'ธันวาคม 2569 (2026-12)', value: '2026-12' },
  { label: 'พฤศจิกายน 2569 (2026-11)', value: '2026-11' },
  { label: 'ตุลาคม 2569 (2026-10)', value: '2026-10' },
])

const selectedSheet = ref(monthOptions.value[0].value)
const currentSheetTitle = ref('')
const rawRows = ref([])
const loading = ref(false)

const selectedStaff = ref(null)
const selectedPayment = ref(null)
const staffFilterOptions = ref([])

const columns = [
  { name: 'วันที่ทำงาน', label: 'วันที่ทำงาน', field: 'วันที่ทำงาน', sortable: true, align: 'left' },
  { name: 'คนขับรถ', label: 'คนขับรถ', field: 'คนขับรถ', sortable: true, align: 'left' },
  { name: 'พนักงาน', label: 'พนักงาน', field: 'พนักงาน', sortable: true, align: 'left' },
  {
    name: 'ชื่อลูกค้า/บริษัท',
    label: 'ชื่อลูกค้า/บริษัท',
    field: 'ชื่อลูกค้า/บริษัท',
    sortable: true,
    align: 'left',
  },
  { name: 'เบอร์โทร', label: 'เบอร์โทร', field: 'เบอร์โทร', align: 'left' },
  { name: 'สถานที่', label: 'สถานที่', field: 'สถานที่', align: 'left' },
  {
    name: 'ประเภทบริการ',
    label: 'ประเภทบริการ',
    field: 'ประเภทบริการ',
    sortable: true,
    align: 'left',
  },
  { name: 'การชำระเงิน', label: 'การชำระเงิน', field: 'การชำระเงิน', sortable: true, align: 'left' },
  { name: 'ราคา', label: 'ราคา', field: 'ราคา', sortable: true, align: 'right' },
  { name: 'หมายเหตุ', label: 'หมายเหตุ', field: 'หมายเหตุ', align: 'left' },
]

// แปลงค่าวันที่ทำงานให้เป็นข้อความมาตรฐาน เพื่อตัดวันที่ซ้ำกันได้แม่นยำ
function normalizeDate(val) {
  if (!val) return ''
  const str = String(val).trim()
  const dateObj = new Date(str)
  if (!isNaN(dateObj.getTime())) {
    const y = dateObj.getFullYear()
    const m = String(dateObj.getMonth() + 1).padStart(2, '0')
    const d = String(dateObj.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  return str
}

// แปลงยอดเงินให้เป็นตัวเลขสะอาดๆ
function parsePrice(val) {
  if (typeof val === 'number') return val
  if (!val) return 0
  const cleaned = String(val).replace(/[^0-9.-]+/g, '')
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : num
}

function formatCurrency(val) {
  return parsePrice(val).toLocaleString('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

function getPaymentColor(method) {
  const text = String(method || '').toLowerCase()
  if (text.includes('สด') || text.includes('โอน') || text.includes('จ่ายแล้ว')) return 'positive'
  if (text.includes('วางบิล') || text.includes('เครดิต') || text.includes('รอ')) return 'warning'
  return 'grey-7'
}

// ดึงรายชื่อคนขับรถและพนักงานทั้งหมดจากคอลัมน์ คนขับรถ และ พนักงาน
const allStaffNames = computed(() => {
  const nameSet = new Set()
  rawRows.value.forEach((row) => {
    const driver = String(row['คนขับรถ'] || '').trim()
    const staff = String(row['พนักงาน'] || '').trim()
    if (driver) nameSet.add(driver)
    if (staff) nameSet.add(staff)
  })
  return Array.from(nameSet).sort((a, b) => a.localeCompare(b, 'th'))
})

const staffOptions = computed(() => {
  return staffFilterOptions.value.length > 0 ? staffFilterOptions.value : allStaffNames.value
})

function filterStaff(val, update) {
  update(() => {
    if (!val) {
      staffFilterOptions.value = allStaffNames.value
      return
    }
    const needle = val.toLowerCase()
    staffFilterOptions.value = allStaffNames.value.filter((v) => v.toLowerCase().includes(needle))
  })
}

const paymentOptions = computed(() => {
  const set = new Set()
  rawRows.value.forEach((row) => {
    const pay = String(row['การชำระเงิน'] || '').trim()
    if (pay) set.add(pay)
  })
  return Array.from(set)
})

// กรองแถวตามชื่อคนขับรถ/พนักงาน และช่องทางชำระเงิน
const filteredRows = computed(() => {
  return rawRows.value.filter((row) => {
    if (selectedStaff.value) {
      const target = selectedStaff.value.trim()
      const driver = String(row['คนขับรถ'] || '').trim()
      const staff = String(row['พนักงาน'] || '').trim()
      if (driver !== target && staff !== target) return false
    }
    if (selectedPayment.value) {
      const pay = String(row['การชำระเงิน'] || '').trim()
      if (pay !== selectedPayment.value) return false
    }
    return true
  })
})

// รายการวันที่ลงงานแบบไม่ซ้ำวัน
const uniqueWorkDates = computed(() => {
  const dateSet = new Set()
  filteredRows.value.forEach((row) => {
    const norm = normalizeDate(row['วันที่ทำงาน'])
    if (norm) dateSet.add(norm)
  })
  return Array.from(dateSet).sort()
})

// จำนวนวันทำงาน
const workingDaysCount = computed(() => uniqueWorkDates.value.length)

// ยอดรวมราคา
const totalAmount = computed(() => {
  return filteredRows.value.reduce((sum, row) => sum + parsePrice(row['ราคา']), 0)
})

async function fetchSheetData() {
  if (!GAS_WEB_APP_URL || GAS_WEB_APP_URL.includes('YOUR_DEPLOYMENT_ID')) {
    $q.notify({
      type: 'warning',
      message: 'กรุณาใส่ลิงก์ Web App (/exec) ของ Google Apps Script ในตัวแปร GAS_WEB_APP_URL ก่อนครับ',
    })
    return
  }

  loading.value = true
  selectedStaff.value = null
  selectedPayment.value = null

  try {
    const url = `${GAS_WEB_APP_URL}?sheet=${encodeURIComponent(selectedSheet.value)}`
    const res = await fetch(url)
    const data = await res.json()

    if (data.error) {
      throw new Error(data.error)
    }

    currentSheetTitle.value = data.sheet || selectedSheet.value
    rawRows.value = (data.rows || []).map((r, idx) => ({
      ...r,
      __index: idx,
    }))
    staffFilterOptions.value = allStaffNames.value
  } catch (err) {
    $q.notify({
      type: 'negative',
      message: `ดึงข้อมูลไม่สำเร็จ: ${err.message || err}`,
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchSheetData()
})
</script>
