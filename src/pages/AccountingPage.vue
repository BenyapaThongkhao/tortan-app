<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container>
      <q-page class="q-pa-sm q-pa-md-md bg-grey-1">
        <div class="q-mx-auto" style="max-width: 960px;">
          <!-- แถบสลับ 2 หน้าหลักด้านบน -->
          <q-card flat bordered class="q-mb-md bg-white clean-card">
            <q-card-section class="q-pa-xs">
              <div class="row q-col-gutter-xs">
                <div class="col-6">
                  <q-btn
                    class="full-width mode-btn text-weight-bold"
                    :unelevated="activeTab === 'accounting'"
                    :flat="activeTab !== 'accounting'"
                    :color="activeTab === 'accounting' ? 'primary' : 'grey-8'"
                    icon="assessment"
                    label="บัญชี"
                    @click="activeTab = 'accounting'"
                  />
                </div>
                <div class="col-6">
                  <q-btn
                    class="full-width mode-btn text-weight-bold"
                    :unelevated="activeTab === 'search'"
                    :flat="activeTab !== 'search'"
                    :color="activeTab === 'search' ? 'teal-8' : 'grey-8'"
                    icon="search"
                    label="ค้นหางาน"
                    @click="activeTab = 'search'"
                  />
                </div>
              </div>
            </q-card-section>
          </q-card>

          <!-- ==================== หน้า 1: บัญชี ==================== -->
          <div v-if="activeTab === 'accounting'">
            <q-card flat bordered class="q-mb-md bg-white clean-card">
              <q-card-section class="q-py-md">
                <div class="row items-center justify-between q-gutter-xs">
                  <div>
                    <div class="text-h6 text-weight-bold text-primary">
                      สรุปจำนวนงานรายเดือน
                    </div>
                    <div class="text-caption text-grey-6">
                      เลือกเดือนและรายชื่อเพื่อดูจำนวนงานและรายละเอียด
                    </div>
                  </div>
                  <q-btn
                    flat
                    dense
                    round
                    color="primary"
                    icon="refresh"
                    :loading="loading"
                    @click="fetchSheetData(true)"
                  >
                    <q-tooltip>ดึงข้อมูลใหม่จากชีท</q-tooltip>
                  </q-btn>
                </div>
              </q-card-section>

              <q-separator class="bg-grey-2" />

              <q-card-section class="row q-col-gutter-sm q-py-md">
                <div class="col-12 col-sm-4">
                  <q-select
                    v-model="selectedSheet"
                    :options="monthOptions"
                    label="เลือกเดือน"
                    color="primary"
                    outlined
                    dense
                    @update:model-value="fetchSheetData(false)"
                  />
                </div>

                <div class="col-12 col-sm-4">
                  <q-select
                    v-model="selectedStaff"
                    :options="staffOptions"
                    label="คนขับรถ / พนักงาน"
                    color="primary"
                    outlined
                    dense
                    clearable
                    use-input
                    input-debounce="0"
                    @filter="filterStaff"
                  />
                </div>

                <div class="col-12 col-sm-4">
                  <q-select
                    v-model="selectedPayment"
                    :options="paymentOptions"
                    label="การชำระเงิน"
                    color="teal-8"
                    outlined
                    dense
                    clearable
                  />
                </div>
              </q-card-section>
            </q-card>

            <!-- สรุปจำนวนงานและจำนวนวัน -->
            <div class="row q-col-gutter-sm q-mb-md">
              <div class="col-6">
                <q-card flat bordered class="bg-white clean-card accent-blue full-height">
                  <q-card-section class="q-py-md">
                    <div class="text-caption text-weight-medium text-primary">
                      จำนวนงานทั้งหมด
                    </div>
                    <div class="text-h4 text-weight-bold text-primary q-mt-xs">
                      {{ summaryStats.jobCount }}
                      <span class="text-body2 text-weight-medium text-grey-7">งาน</span>
                    </div>
                    <div class="text-caption text-grey-7 q-mt-xs ellipsis">
                      {{ selectedStaff ? `ผู้ทำ: ${selectedStaff}` : 'ทุกทีมงาน' }}
                    </div>
                  </q-card-section>
                </q-card>
              </div>

              <div class="col-6">
                <q-card flat bordered class="bg-white clean-card accent-teal full-height">
                  <q-card-section class="q-py-md">
                    <div class="text-caption text-weight-medium text-teal-8">
                      วันที่ออกทำงาน
                    </div>
                    <div class="text-h4 text-weight-bold text-teal-8 q-mt-xs">
                      {{ summaryStats.daysList.length }}
                      <span class="text-body2 text-weight-medium text-grey-7">วัน</span>
                    </div>
                    <div class="text-caption text-grey-7 q-mt-xs ellipsis">
                      {{ currentSheetTitle || '-' }}
                    </div>
                  </q-card-section>
                </q-card>
              </div>
            </div>

            <!-- รายละเอียดจำนวนงานรายวัน -->
            <q-card flat bordered class="q-mb-md bg-white clean-card" v-if="summaryStats.daysList.length > 0">
              <q-card-section class="q-py-sm q-px-md">
                <div class="row items-center justify-between q-mb-xs">
                  <div class="text-body2 text-grey-9">
                    รวม <strong class="text-primary">{{ summaryStats.jobCount }} งาน</strong> ใน
                    <strong class="text-teal-8">{{ summaryStats.daysList.length }} วัน</strong>
                    <span class="text-grey-6">
                      • เฉลี่ย {{ summaryStats.avgPerDay }} งาน/วัน
                    </span>
                  </div>
                  <q-btn
                    v-if="summaryStats.daysList.length > 7"
                    flat
                    dense
                    no-caps
                    color="primary"
                    :label="showAllDays ? 'ย่อ' : 'ดูทั้งหมด'"
                    @click="showAllDays = !showAllDays"
                  />
                </div>

                <q-separator class="bg-grey-2 q-my-xs" />

                <div class="q-gutter-y-xs">
                  <div
                    v-for="item in visibleDaysList"
                    :key="item.date"
                    class="row items-center justify-between q-py-xs q-px-sm bg-grey-1 rounded-borders text-body2"
                  >
                    <span class="text-grey-8">{{ item.label }}</span>
                    <span class="text-weight-bold text-primary">{{ item.count }} งาน</span>
                  </div>
                </div>
              </q-card-section>
            </q-card>

            <!-- หัวข้อรายการงาน -->
            <div class="row items-center justify-between q-mb-xs q-px-xs">
              <div class="text-body2 text-weight-bold text-grey-9">
                รายการงาน <span class="text-primary">({{ filteredRows.length }})</span>
              </div>
              <div class="text-caption text-grey-6" v-if="filteredRows.length > displayLimit">
                แสดง {{ visibleRows.length }} / {{ filteredRows.length }}
              </div>
            </div>

            <!-- สถานะกำลังโหลด -->
            <div v-if="loading && rawRows.length === 0" class="q-pa-lg text-center bg-white clean-card q-mb-md">
              <q-spinner color="primary" size="2em" />
              <div class="text-caption text-grey-6 q-mt-sm">กำลังโหลดข้อมูล...</div>
            </div>

            <!-- การ์ดรายการงานแต่ละงาน -->
            <div v-else-if="visibleRows.length > 0" class="q-gutter-sm">
              <q-card
                v-for="(row, idx) in visibleRows"
                :key="row.__index"
                flat
                bordered
                class="bg-white clean-card job-card"
              >
                <q-card-section class="q-py-sm q-px-md">
                  <div class="row items-center justify-between q-mb-xs">
                    <div class="text-caption text-weight-bold text-teal-8">
                      #{{ idx + 1 }} • {{ row.__displayDate }}
                    </div>
                    <span
                      class="text-caption text-weight-medium q-px-sm q-py-2xs rounded-borders"
                      :class="getPaymentBadgeClass(row['การชำระเงิน'])"
                    >
                      {{ row['การชำระเงิน'] || 'ไม่ระบุ' }}
                    </span>
                  </div>

                  <div class="text-subtitle1 text-weight-bold text-grey-9 q-mb-xs">
                    {{ row['ชื่อลูกค้า/บริษัท'] || '-' }}
                  </div>

                  <div class="text-body2 text-grey-8 q-gutter-y-2xs">
                    <div>
                      <span class="text-grey-6">ทีมงาน:</span>
                      <span class="text-weight-medium text-grey-9">{{ row.__team }}</span>
                    </div>
                    <div v-if="row['ประเภทบริการ']">
                      <span class="text-grey-6">บริการ:</span>
                      <span class="text-primary text-weight-medium">{{ row['ประเภทบริการ'] }}</span>
                    </div>
                    <div v-if="row['สถานที่']">
                      <span class="text-grey-6">สถานที่:</span>
                      {{ row['สถานที่'] }}
                    </div>
                    <div v-if="row['เบอร์โทร']">
                      <span class="text-grey-6">โทร:</span>
                      <a :href="`tel:${row['เบอร์โทร']}`" class="text-primary text-weight-medium">
                        {{ row['เบอร์โทร'] }}
                      </a>
                    </div>
                    <div v-if="row['หมายเหตุ']">
                      <span class="text-grey-6">หมายเหตุ:</span>
                      {{ row['หมายเหตุ'] }}
                    </div>
                  </div>
                </q-card-section>
              </q-card>

              <div class="text-center q-pt-sm q-pb-md" v-if="filteredRows.length > displayLimit">
                <q-btn
                  outline
                  no-caps
                  color="primary"
                  :label="`แสดงเพิ่ม (${filteredRows.length - displayLimit} รายการ)`"
                  @click="displayLimit += 20"
                />
              </div>
            </div>

            <q-card v-else flat bordered class="bg-white clean-card q-pa-lg text-center">
              <div class="text-body2 text-grey-6">ไม่พบรายการงานตามตัวกรองที่เลือก</div>
            </q-card>
          </div>

          <!-- ==================== หน้า 2: ค้นหางาน ==================== -->
          <div v-else>
            <q-card flat bordered class="q-mb-md bg-white clean-card accent-teal">
              <q-card-section class="q-py-md">
                <div class="row items-center justify-between q-gutter-xs q-mb-sm">
                  <div>
                    <div class="text-h6 text-weight-bold text-teal-8">
                      ค้นหางานและสถานที่ทำงาน
                    </div>
                    <div class="text-caption text-grey-6">
                      พิมพ์ชื่องาน ประเภทบริการ สถานที่ หรือชื่อลูกค้าเพื่อดึงข้อมูลขึ้นมาดู
                    </div>
                  </div>
                  <q-btn
                    flat
                    dense
                    round
                    color="teal-8"
                    icon="refresh"
                    :loading="loading"
                    @click="fetchSheetData(true)"
                  >
                    <q-tooltip>ดึงข้อมูลใหม่จากชีท</q-tooltip>
                  </q-btn>
                </div>

                <div class="row q-col-gutter-sm">
                  <div class="col-12 col-sm-7">
                    <q-input
                      v-model="searchKeyword"
                      label="พิมพ์ชื่องาน หรือ สถานที่ทำงาน..."
                      placeholder="เช่น ท่อตัน, ล้างท่อ, ป่าตอง, กะทู้..."
                      color="teal-8"
                      outlined
                      dense
                      clearable
                    >
                      <template v-slot:prepend>
                        <q-icon name="search" color="teal-8" />
                      </template>
                    </q-input>
                  </div>

                  <div class="col-12 col-sm-5">
                    <q-select
                      v-model="selectedSheet"
                      :options="monthOptions"
                      label="เลือกเดือนที่ค้นหา"
                      color="teal-8"
                      outlined
                      dense
                      @update:model-value="fetchSheetData(false)"
                    />
                  </div>
                </div>
              </q-card-section>
            </q-card>

            <div class="row items-center justify-between q-mb-xs q-px-xs">
              <div class="text-body2 text-weight-bold text-grey-9">
                พบข้อมูล <span class="text-teal-8">{{ searchResults.length }}</span> รายการ
                <span v-if="searchKeyword" class="text-caption text-grey-6">
                  (คำค้นหา: "{{ searchKeyword }}")
                </span>
              </div>
              <div class="text-caption text-grey-6" v-if="searchResults.length > searchDisplayLimit">
                แสดง {{ visibleSearchResults.length }} / {{ searchResults.length }}
              </div>
            </div>

            <div v-if="loading && rawRows.length === 0" class="q-pa-lg text-center bg-white clean-card q-mb-md">
              <q-spinner color="teal-8" size="2em" />
              <div class="text-caption text-grey-6 q-mt-sm">กำลังค้นหาข้อมูล...</div>
            </div>

            <div v-else-if="visibleSearchResults.length > 0" class="q-gutter-sm">
              <q-card
                v-for="(row, idx) in visibleSearchResults"
                :key="row.__index"
                flat
                bordered
                class="bg-white clean-card search-card"
              >
                <q-card-section class="q-py-sm q-px-md">
                  <div class="row items-center justify-between q-mb-xs">
                    <div class="text-caption text-weight-bold text-teal-8">
                      #{{ idx + 1 }} • {{ row.__displayDate }}
                    </div>
                    <span
                      class="text-caption text-weight-medium q-px-sm q-py-2xs rounded-borders"
                      :class="getPaymentBadgeClass(row['การชำระเงิน'])"
                    >
                      {{ row['การชำระเงิน'] || 'ไม่ระบุ' }}
                    </span>
                  </div>

                  <div class="text-subtitle1 text-weight-bold text-grey-9 q-mb-xs">
                    {{ row['ชื่อลูกค้า/บริษัท'] || '-' }}
                  </div>

                  <div class="text-body2 text-grey-8 q-gutter-y-2xs">
                    <div v-if="row['ประเภทบริการ']">
                      <span class="text-grey-6">ชื่องาน / บริการ:</span>
                      <span class="text-teal-8 text-weight-bold">{{ row['ประเภทบริการ'] }}</span>
                    </div>
                    <div v-if="row['สถานที่']">
                      <span class="text-grey-6">สถานที่ทำงาน:</span>
                      <span class="text-weight-medium text-grey-9">{{ row['สถานที่'] }}</span>
                    </div>
                    <div>
                      <span class="text-grey-6">ทีมงาน:</span>
                      <span class="text-weight-medium text-grey-9">{{ row.__team }}</span>
                    </div>
                    <div v-if="row['เบอร์โทร']">
                      <span class="text-grey-6">โทร:</span>
                      <a :href="`tel:${row['เบอร์โทร']}`" class="text-primary text-weight-medium">
                        {{ row['เบอร์โทร'] }}
                      </a>
                    </div>
                    <div v-if="row['หมายเหตุ']">
                      <span class="text-grey-6">หมายเหตุ:</span>
                      {{ row['หมายเหตุ'] }}
                    </div>
                  </div>
                </q-card-section>
              </q-card>

              <div class="text-center q-pt-sm q-pb-md" v-if="searchResults.length > searchDisplayLimit">
                <q-btn
                  outline
                  no-caps
                  color="teal-8"
                  :label="`แสดงเพิ่ม (${searchResults.length - searchDisplayLimit} รายการ)`"
                  @click="searchDisplayLimit += 20"
                />
              </div>
            </div>

            <q-card v-else flat bordered class="bg-white clean-card q-pa-lg text-center">
              <div class="text-body2 text-grey-6">
                {{
                  searchKeyword
                    ? `ไม่พบงานหรือสถานที่ที่ตรงกับ "${searchKeyword}"`
                    : 'พิมพ์ชื่องานหรือสถานที่ทำงานในช่องด้านบนเพื่อค้นหา'
                }}
              </div>
            </q-card>
          </div>
        </div>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useQuasar } from 'quasar'

const $q = useQuasar()

const GAS_WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbw7aW2EhPOcZM38f-l9UCEemfat4eq_jXYV5E7Tw0XgX3Hk2dLotN8EU9k4lE139ZoKjg/exec'

const KNOWN_STAFF_LIST = [
  'ตะวัน',
  'อาร์ม',
  'โอ๊บ',
  'ปาล์ม',
  'ต้น',
  'แมน',
  'เอ',
  'จอม',
  'ออฟฟิศ',
  'นายหัว'
]

const CACHE_TTL_MS = 5 * 60 * 1000
const INITIAL_LIMIT = 20

const activeTab = ref('accounting')
const monthOptions = ref([])
const selectedSheet = ref('')
const currentSheetTitle = ref('')
const rawRows = ref([])
const loading = ref(false)

const selectedStaff = ref(null)
const selectedPayment = ref(null)
const staffFilterOptions = ref([])
const displayLimit = ref(INITIAL_LIMIT)
const showAllDays = ref(false)

const searchKeyword = ref('')
const searchDisplayLimit = ref(INITIAL_LIMIT)

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (Date.now() - parsed.ts > CACHE_TTL_MS) {
      sessionStorage.removeItem(key)
      return null
    }
    return parsed.data
  } catch {
    return null
  }
}

function writeCache(key, data) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }))
  } catch {
    // ข้ามเมื่อหน่วยความจำเต็ม
  }
}

function extractNames(val) {
  if (!val) return []
  return String(val)
    .split(/[,/]+/)
    .map((name) => name.trim())
    .filter((name) => name !== '' && name !== '-')
}

function normalizeDateKey(val) {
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

function formatDisplayDate(val) {
  if (!val) return '-'
  const str = String(val).trim()
  const dateObj = new Date(str)
  if (!isNaN(dateObj.getTime())) {
    const d = String(dateObj.getDate()).padStart(2, '0')
    const m = String(dateObj.getMonth() + 1).padStart(2, '0')
    const y = dateObj.getFullYear()
    return `${d}/${m}/${y}`
  }
  return str
}

function formatShortDateFromKey(isoOrStr) {
  if (!isoOrStr) return '-'
  const parts = String(isoOrStr).split('-')
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }
  return formatDisplayDate(isoOrStr)
}

function formatTeamText(row) {
  const driver = String(row['คนขับรถ'] || '').trim()
  const staff = String(row['พนักงาน'] || '').trim()
  if (driver && staff) return `${driver} / ${staff}`
  return driver || staff || '-'
}

function getPaymentBadgeClass(method) {
  const text = String(method || '').toLowerCase()
  if (text.includes('สด') || text.includes('โอน') || text.includes('จ่ายแล้ว')) {
    return 'bg-green-1 text-green-9'
  }
  if (text.includes('วางบิล') || text.includes('เครดิต') || text.includes('รอ')) {
    return 'bg-amber-1 text-amber-9'
  }
  return 'bg-grey-2 text-grey-8'
}

// เตรียมฟิลด์ที่ใช้ค้นหาและแสดงผลล่วงหน้าครั้งเดียวตอนโหลดชีท เพื่อลดภาระตอนเลื่อนหรือพิมพ์ค้นหา
const indexedRows = computed(() => {
  return rawRows.value.map((r, idx) => {
    const drivers = extractNames(r['คนขับรถ'])
    const staffs = extractNames(r['พนักงาน'])
    const dateKey = normalizeDateKey(r['วันที่ทำงาน']) || 'ไม่ระบุวันที่'
    const searchBlob = [
      r['ประเภทบริการ'],
      r['สถานที่'],
      r['ชื่อลูกค้า/บริษัท'],
      r['คนขับรถ'],
      r['พนักงาน'],
      r['หมายเหตุ']
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return {
      ...r,
      __index: idx,
      __drivers: drivers,
      __staffs: staffs,
      __dateKey: dateKey,
      __displayDate: formatDisplayDate(r['วันที่ทำงาน']),
      __team: formatTeamText(r),
      __searchBlob: searchBlob
    }
  })
})

const allStaffNames = computed(() => {
  const foundSet = new Set()
  indexedRows.value.forEach((row) => {
    row.__drivers.forEach((n) => foundSet.add(n))
    row.__staffs.forEach((n) => foundSet.add(n))
  })

  const ordered = KNOWN_STAFF_LIST.filter((name) => foundSet.has(name))
  const others = Array.from(foundSet)
    .filter((name) => !KNOWN_STAFF_LIST.includes(name))
    .sort((a, b) => a.localeCompare(b, 'th'))

  return [...ordered, ...others]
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
    staffFilterOptions.value = allStaffNames.value.filter((v) =>
      v.toLowerCase().includes(needle)
    )
  })
}

const paymentOptions = computed(() => {
  const set = new Set()
  indexedRows.value.forEach((row) => {
    const pay = String(row['การชำระเงิน'] || '').trim()
    if (pay) set.add(pay)
  })
  return Array.from(set)
})

const filteredRows = computed(() => {
  const staffTarget = selectedStaff.value ? selectedStaff.value.trim() : ''
  const payTarget = selectedPayment.value ? selectedPayment.value.trim() : ''

  if (!staffTarget && !payTarget) return indexedRows.value

  return indexedRows.value.filter((row) => {
    if (staffTarget) {
      if (!row.__drivers.includes(staffTarget) && !row.__staffs.includes(staffTarget)) {
        return false
      }
    }
    if (payTarget) {
      if (String(row['การชำระเงิน'] || '').trim() !== payTarget) return false
    }
    return true
  })
})

watch([selectedStaff, selectedPayment, selectedSheet], () => {
  displayLimit.value = INITIAL_LIMIT
  showAllDays.value = false
  searchDisplayLimit.value = INITIAL_LIMIT
})

watch(searchKeyword, () => {
  searchDisplayLimit.value = INITIAL_LIMIT
})

const visibleRows = computed(() => filteredRows.value.slice(0, displayLimit.value))

const summaryStats = computed(() => {
  const rows = filteredRows.value
  const map = new Map()
  for (let i = 0; i < rows.length; i++) {
    const d = rows[i].__dateKey
    map.set(d, (map.get(d) || 0) + 1)
  }

  const daysList = Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({
      date,
      label: formatShortDateFromKey(date),
      count
    }))

  const jobCount = rows.length
  const avgPerDay = (jobCount / Math.max(daysList.length, 1)).toFixed(1)

  return { jobCount, daysList, avgPerDay }
})

const visibleDaysList = computed(() => {
  if (showAllDays.value) return summaryStats.value.daysList
  return summaryStats.value.daysList.slice(0, 7)
})

const searchResults = computed(() => {
  const kw = String(searchKeyword.value || '').trim().toLowerCase()
  if (!kw) return indexedRows.value
  return indexedRows.value.filter((row) => row.__searchBlob.includes(kw))
})

const visibleSearchResults = computed(() => {
  return searchResults.value.slice(0, searchDisplayLimit.value)
})

async function fetchSheetNames(force = false) {
  const cacheKey = 'gas_sheets_list'
  const cached = !force ? readCache(cacheKey) : null
  if (cached && cached.length > 0) {
    monthOptions.value = cached
    selectedSheet.value = cached[0]
    await fetchSheetData(false)
    return
  }

  loading.value = true
  try {
    const res = await fetch(`${GAS_WEB_APP_URL}?action=getSheets`)
    const data = await res.json()
    if (data.sheets && data.sheets.length > 0) {
      monthOptions.value = data.sheets
      writeCache(cacheKey, data.sheets)
      selectedSheet.value = data.sheets[0]
      await fetchSheetData(force)
    }
  } catch (err) {
    $q.notify({
      type: 'negative',
      message: `โหลดรายชื่อเดือนไม่สำเร็จ: ${err.message || err}`
    })
    loading.value = false
  }
}

async function fetchSheetData(force = false) {
  if (!selectedSheet.value) return
  const sheetName = selectedSheet.value
  const cacheKey = `gas_sheet_data_${sheetName}`

  selectedStaff.value = null
  selectedPayment.value = null

  const cached = !force ? readCache(cacheKey) : null
  if (cached) {
    currentSheetTitle.value = cached.sheet || sheetName
    rawRows.value = cached.rows || []
    staffFilterOptions.value = allStaffNames.value
    return
  }

  loading.value = true
  try {
    const url = `${GAS_WEB_APP_URL}?action=getData&sheet=${encodeURIComponent(sheetName)}`
    const res = await fetch(url)
    const data = await res.json()

    if (data.error) {
      throw new Error(data.error)
    }

    currentSheetTitle.value = data.sheet || sheetName
    rawRows.value = data.rows || []
    staffFilterOptions.value = allStaffNames.value
    writeCache(cacheKey, { sheet: currentSheetTitle.value, rows: rawRows.value })
  } catch (err) {
    $q.notify({
      type: 'negative',
      message: `ดึงข้อมูลไม่สำเร็จ: ${err.message || err}`
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchSheetNames(false)
})
</script>

<style scoped>
.clean-card {
  border-radius: 12px;
  border-color: #e5e7eb;
}

.mode-btn {
  border-radius: 10px;
  min-height: 40px;
}

.accent-blue {
  border-left: 4px solid #1976d2;
}

.accent-teal {
  border-left: 4px solid #00796b;
}

.job-card {
  border-left: 3px solid #1976d2;
}

.search-card {
  border-left: 3px solid #00796b;
}

.q-py-2xs {
  padding-top: 2px;
  padding-bottom: 2px;
}

.q-gutter-y-2xs > * + * {
  margin-top: 2px;
}
</style>