<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container>
      <q-page class="page-bg q-pa-sm q-pa-md-md page-bottom-pad">
        <div class="q-mx-auto" style="max-width: 960px;">

          <!-- ==================== ตัวกรอง (ช่วง -> ปี/เดือน [กลางวัน & กลางคืน] -> ปฏิทิน) ==================== -->
          <q-card flat class="surface-card q-mb-md">
            <q-card-section class="q-py-sm q-px-md">
              <!-- แถว 1: ช่วง (กลางวัน / กลางคืน) -->
              <div class="filter-row">
                <span class="filter-label">ช่วง:</span>
                <div class="row q-gutter-xs items-center flex-1">
                  <button
                    class="filter-chip"
                    :class="{ 'chip-active-day': shiftMode === 'day' }"
                    @click="selectShift('day')"
                  >
                    กลางวัน
                  </button>
                  <button
                    v-if="nightSheets.length > 0"
                    class="filter-chip"
                    :class="{ 'chip-active-night': shiftMode === 'night' }"
                    @click="selectShift('night')"
                  >
                    กลางคืน
                  </button>
                  <q-space />
                  <q-btn
                    flat
                    dense
                    round
                    size="sm"
                    color="primary"
                    icon="refresh"
                    :loading="loading"
                    @click="refreshCurrentMode"
                  >
                    <q-tooltip>รีเฟรชข้อมูลล่าสุด</q-tooltip>
                  </q-btn>
                </div>
              </div>

              <!-- แถว 2: ปี (กดปีซ้ำเพื่อดูทั้งหมดของปีนั้น) -->
              <div v-if="shiftMode === 'day' || shiftMode === 'night'" class="filter-row q-mt-xs">
                <span class="filter-label">ปี:</span>
                <div class="flex-1">
                  <div class="row q-gutter-xs items-center flex-wrap">
                    <button
                      v-for="yrItem in activeYearChipList"
                      :key="yrItem.year"
                      class="filter-chip"
                      :class="{
                        'chip-active-blue': selectedYear === yrItem.year && yrItem.hasData,
                        'chip-soft-empty': !yrItem.hasData && selectedYear !== yrItem.year,
                        'chip-selected-empty': !yrItem.hasData && selectedYear === yrItem.year
                      }"
                      @click="onYearClick(yrItem)"
                    >
                      {{ yrItem.year }}
                    </button>
                    <button
                      v-for="sumSheet in currentYearSummarySheets"
                      :key="sumSheet.name"
                      class="filter-chip chip-soft"
                      :class="{ 'chip-active-navy': selectedSheet === sumSheet.name }"
                      @click="selectSheet(sumSheet.name)"
                    >
                      {{ sumSheet.shortLabel }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- แถว 3: เดือน 1-12 (ทั้งกลางวันและกลางคืน: มีข้อมูล = สีเข้ม, ไม่มีข้อมูล = สีอ่อน) -->
              <div v-if="(shiftMode === 'day' || shiftMode === 'night') && selectedYear" class="filter-row q-mt-xs">
                <span class="filter-label">เดือน:</span>
                <div class="month-grid flex-1">
                  <button
                    v-for="m in 12"
                    :key="m"
                    class="month-btn"
                    :class="{
                      'month-btn-active': !isYearAllMode && (
                        shiftMode === 'night'
                          ? nightSelectedMonth === m
                          : (!!activeYearMonthMap[selectedYear]?.[m] && selectedSheet === activeYearMonthMap[selectedYear]?.[m])
                      ),
                      'month-btn-empty': !activeYearMonthMap[selectedYear]?.[m] && selectedEmptyMonth !== m,
                      'month-btn-empty-selected': !activeYearMonthMap[selectedYear]?.[m] && selectedEmptyMonth === m
                    }"
                    @click="onMonthClick(m)"
                  >
                    {{ m }}
                  </button>
                </div>
              </div>

              <!-- แถว 4: วัน (ปฏิทินอย่างเดียว แสดงในหน้ารายวัน·ทีม) -->
              <div v-if="activeTab === 'daily' && calendarCells.length > 0 && !emptyNoticeMessage" class="q-mt-sm pt-border">
                <div class="row items-center justify-between q-mb-xs q-gutter-xs">
                  <div class="row items-center q-gutter-xs flex-wrap">
                    <span class="filter-label">วัน:</span>
                    <button
                      class="filter-chip filter-chip-sm"
                      :class="{ 'chip-active-indigo': !selectedDailyDate }"
                      @click="selectedDailyDate = ''"
                    >
                      ทั้งหมด ({{ indexedRows.length }})
                    </button>
                    <button
                      v-if="todayKey && hasDateKey(todayKey)"
                      class="filter-chip filter-chip-sm"
                      :class="{ 'chip-active-indigo': selectedDailyDate === todayKey }"
                      @click="selectedDailyDate = todayKey"
                    >
                      วันนี้
                    </button>
                    <button
                      v-if="yesterdayKey && hasDateKey(yesterdayKey)"
                      class="filter-chip filter-chip-sm"
                      :class="{ 'chip-active-indigo': selectedDailyDate === yesterdayKey }"
                      @click="selectedDailyDate = yesterdayKey"
                    >
                      เมื่อวาน
                    </button>
                    <button
                      v-if="unparsedDateCount > 0"
                      class="filter-chip filter-chip-sm"
                      :class="{ 'chip-active-indigo': selectedDailyDate === 'ไม่ระบุวันที่' }"
                      @click="selectedDailyDate = 'ไม่ระบุวันที่'"
                    >
                      ไม่ระบุวัน ({{ unparsedDateCount }})
                    </button>
                    <button
                      v-if="selectedDailyDate"
                      class="filter-chip filter-chip-sm chip-soft"
                      @click="selectedDailyDate = ''"
                    >
                      ล้างวัน ({{ formatThaiDateFull(selectedDailyDate) }})
                    </button>
                  </div>
                </div>

                <div class="calendar-box">
                  <div class="row items-center justify-between q-mb-xs q-px-xs">
                    <span class="text-caption text-weight-bold text-grey-8">
                      {{ calendarMonthLabel }}
                    </span>
                  </div>
                  <div class="calendar-weekdays">
                    <span
                      v-for="(wd, wdIdx) in ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส']"
                      :key="wd"
                      :class="{ 'wd-sun': wdIdx === 0, 'wd-sat': wdIdx === 6 }"
                    >
                      {{ wd }}
                    </span>
                  </div>
                  <div class="calendar-grid">
                    <div
                      v-for="(cell, cIdx) in calendarCells"
                      :key="cIdx"
                      class="cal-cell"
                      :class="{
                        'cal-empty': !cell.day,
                        'cal-no-jobs': cell.day && cell.count === 0,
                        'cal-has-jobs': cell.count > 0,
                        'cal-selected': cell.dateKey && cell.dateKey === selectedDailyDate,
                        'cal-sun': cell.dow === 0,
                        'cal-sat': cell.dow === 6
                      }"
                      @click="onCalendarCellClick(cell)"
                    >
                      <template v-if="cell.day">
                        <div class="cal-day">{{ cell.day }}</div>
                        <div v-if="cell.count > 0" class="cal-job-count">{{ cell.count }}</div>
                      </template>
                    </div>
                  </div>
                </div>
              </div>

              <!-- สถานะกำลังดู + ข้อความแจ้งด้านล่างเมื่อกดปี/เดือนสีอ่อนที่ไม่มีข้อมูล -->
              <div class="row items-center justify-between text-caption text-grey-6 q-mt-xs">
                <span class="ellipsis">
                  กำลังดู: <strong class="text-grey-9">{{ currentSheetTitle || selectedSheet || '-' }}</strong>
                </span>
                <span v-if="loading">กำลังโหลด...</span>
              </div>
              <div v-if="emptyNoticeMessage" class="empty-notice-bar q-mt-xs">
                {{ emptyNoticeMessage }}
              </div>
            </q-card-section>
          </q-card>

          <!-- ==================== หน้า 1: บัญชี ==================== -->
          <div v-if="activeTab === 'accounting'">
            <q-card flat class="surface-card q-mb-md">
              <q-card-section class="row q-col-gutter-sm q-py-sm">
                <div class="col-12 col-sm-6">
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
                <div class="col-12 col-sm-6">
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

            <div class="row q-col-gutter-sm q-mb-md">
              <div class="col-6">
                <div class="kpi-card kpi-blue">
                  <div class="kpi-label">จำนวนงานทั้งหมด</div>
                  <div class="kpi-value text-primary">
                    {{ summaryStats.jobCount.toLocaleString() }}
                    <span class="kpi-unit">งาน</span>
                  </div>
                  <div class="kpi-foot ellipsis">
                    {{ selectedStaff ? `ผู้ทำ: ${selectedStaff}` : 'ทุกทีมงาน' }}
                  </div>
                </div>
              </div>
              <div class="col-6">
                <div class="kpi-card kpi-teal">
                  <div class="kpi-label">วันที่ออกทำงาน</div>
                  <div class="kpi-value text-teal-8">
                    {{ summaryStats.daysList.length }}
                    <span class="kpi-unit">วัน</span>
                  </div>
                  <div class="kpi-foot ellipsis">{{ currentSheetTitle || '-' }}</div>
                </div>
              </div>
            </div>

            <q-card flat class="surface-card q-mb-md" v-if="summaryStats.daysList.length > 0">
              <q-card-section class="q-py-sm q-px-md">
                <div class="row items-center justify-between q-mb-xs">
                  <div class="text-body2 text-grey-9">
                    รวม <strong class="text-primary">{{ summaryStats.jobCount }} งาน</strong>
                    ใน <strong class="text-teal-8">{{ summaryStats.daysList.length }} วัน</strong>
                    <span class="text-grey-6"> • เฉลี่ย {{ summaryStats.avgPerDay }} งาน/วัน</span>
                  </div>
                  <q-btn
                    v-if="summaryStats.daysList.length > 7"
                    flat
                    dense
                    no-caps
                    color="primary"
                    :label="showAllDays ? 'ย่อลง' : 'ดูทั้งหมด'"
                    @click="showAllDays = !showAllDays"
                  />
                </div>
                <div class="day-list">
                  <div
                    v-for="item in visibleDaysList"
                    :key="item.date"
                    class="day-row"
                    @click="jumpToDaily(item.date)"
                  >
                    <span class="text-grey-8">{{ item.label }}</span>
                    <div class="row items-center q-gutter-xs">
                      <span class="text-weight-bold text-primary">{{ item.count }} งาน</span>
                      <q-icon name="chevron_right" size="16px" color="grey-5" />
                    </div>
                  </div>
                </div>
              </q-card-section>
            </q-card>

            <div class="row items-center justify-between q-mb-xs q-px-xs">
              <div class="text-body2 text-weight-bold text-grey-9">
                รายการงาน <span class="text-primary">({{ filteredRows.length }})</span>
              </div>
              <div class="text-caption text-grey-6" v-if="filteredRows.length > displayLimit">
                แสดง {{ visibleRows.length }} / {{ filteredRows.length }}
              </div>
            </div>

            <div v-if="loading && rawRows.length === 0" class="state-box">
              <q-spinner color="primary" size="2em" />
              <div class="text-caption text-grey-6 q-mt-sm">กำลังโหลดข้อมูล...</div>
            </div>

            <div v-else-if="visibleRows.length > 0" class="q-gutter-sm">
              <div v-for="(row, idx) in visibleRows" :key="row.__index" class="job-item-card">
                <div class="row items-center justify-between q-mb-xs">
                  <span class="job-meta">#{{ idx + 1 }} • {{ row.__displayDate }}</span>
                  <span class="pay-badge" :class="getPaymentBadgeClass(row['การชำระเงิน'])">
                    {{ row['การชำระเงิน'] || 'ไม่ระบุ' }}
                  </span>
                </div>
                <div class="job-customer">{{ row['ชื่อลูกค้า/บริษัท'] || '-' }}</div>
                <div class="job-details">
                  <div><span class="detail-label">ทีมงาน:</span> <strong>{{ row.__team }}</strong></div>
                  <div v-if="row['ประเภทบริการ']">
                    <span class="detail-label">บริการ:</span>
                    <span class="text-primary text-weight-medium">{{ row['ประเภทบริการ'] }}</span>
                  </div>
                  <div v-if="row['สถานที่']"><span class="detail-label">สถานที่:</span> {{ row['สถานที่'] }}</div>
                  <div v-if="row['เบอร์โทร']">
                    <span class="detail-label">โทร:</span>
                    <a :href="`tel:${row['เบอร์โทร']}`" class="phone-link">{{ row['เบอร์โทร'] }}</a>
                  </div>
                  <div v-if="row['หมายเหตุ']"><span class="detail-label">หมายเหตุ:</span> {{ row['หมายเหตุ'] }}</div>
                </div>
              </div>

              <div class="text-center q-pt-sm q-pb-md" v-if="filteredRows.length > displayLimit">
                <q-btn
                  outline
                  rounded
                  no-caps
                  color="primary"
                  :label="`แสดงเพิ่ม (${filteredRows.length - displayLimit} รายการ)`"
                  @click="displayLimit += 20"
                />
              </div>
            </div>

            <div v-else class="state-box text-grey-6">
              {{ emptyNoticeMessage || 'ไม่พบรายการงานตามตัวกรองที่เลือก' }}
            </div>
          </div>

          <!-- ==================== หน้า 2: รายวัน·ทีม ==================== -->
          <div v-else-if="activeTab === 'daily'">
            <div v-if="dailySummary.teams.length > 0" class="daily-overview-card q-mb-md">
              <div class="row items-center justify-between q-mb-sm q-gutter-xs">
                <div>
                  <div class="text-caption text-indigo-7 text-weight-medium">
                    {{ selectedDailyDate ? 'สรุปประจำวันที่' : 'สรุปภาพรวมของชีท' }}
                  </div>
                  <div class="text-h6 text-weight-bold text-grey-9">
                    {{ selectedDailyDate ? formatThaiDateFull(selectedDailyDate) : (currentSheetTitle || 'ทั้งหมด') }}
                  </div>
                </div>
                <div class="row items-center q-gutter-xs">
                  <q-btn
                    outline
                    rounded
                    dense
                    no-caps
                    color="indigo-8"
                    :icon="showCharts ? 'visibility_off' : 'bar_chart'"
                    :label="showCharts ? 'ซ่อนกราฟ' : 'ดูกราฟ'"
                    @click="showCharts = !showCharts"
                  />
                  <q-btn
                    unelevated
                    rounded
                    dense
                    no-caps
                    color="indigo-8"
                    icon="content_copy"
                    label="คัดลอก"
                    class="q-px-sm"
                    @click="copyAllDailySummary"
                  />
                </div>
              </div>

              <div class="row q-col-gutter-xs">
                <div class="col-3">
                  <div class="mini-stat">
                    <div class="mini-val text-indigo-8">{{ dailySummary.totalJobs }}</div>
                    <div class="mini-lbl">รวมงาน</div>
                  </div>
                </div>
                <div class="col-3">
                  <div class="mini-stat">
                    <div class="mini-val text-green-8">{{ dailySummary.cashCount }}</div>
                    <div class="mini-lbl">เงินสด</div>
                  </div>
                </div>
                <div class="col-3">
                  <div class="mini-stat">
                    <div class="mini-val text-blue-8">{{ dailySummary.transferCount }}</div>
                    <div class="mini-lbl">โอน</div>
                  </div>
                </div>
                <div class="col-3">
                  <div class="mini-stat">
                    <div class="mini-val text-amber-9">{{ dailySummary.billCount }}</div>
                    <div class="mini-lbl">วางบิล</div>
                  </div>
                </div>
              </div>
            </div>

            <q-slide-transition>
              <q-card flat class="surface-card q-mb-md" v-if="showCharts && dailySummary.totalJobs > 0">
                <q-card-section class="q-py-md">
                  <div class="text-subtitle2 text-weight-bold text-grey-9 q-mb-xs">สัดส่วนการชำระเงิน</div>
                  <div class="ratio-bar q-mb-xs">
                    <div v-if="dailySummary.cashCount > 0" class="ratio-seg seg-cash" :style="{ width: paymentRatio.cash + '%' }" />
                    <div v-if="dailySummary.transferCount > 0" class="ratio-seg seg-transfer" :style="{ width: paymentRatio.transfer + '%' }" />
                    <div v-if="dailySummary.billCount > 0" class="ratio-seg seg-bill" :style="{ width: paymentRatio.bill + '%' }" />
                    <div v-if="dailySummary.otherCount > 0" class="ratio-seg seg-other" :style="{ width: paymentRatio.other + '%' }" />
                  </div>
                  <div class="row q-gutter-sm text-caption text-grey-7 q-mb-md">
                    <span><i class="dot dot-cash" /> เงินสด {{ paymentRatio.cash }}%</span>
                    <span><i class="dot dot-transfer" /> โอน {{ paymentRatio.transfer }}%</span>
                    <span><i class="dot dot-bill" /> วางบิล {{ paymentRatio.bill }}%</span>
                  </div>

                  <q-separator class="bg-grey-2 q-mb-md" />

                  <div class="text-subtitle2 text-weight-bold text-grey-9 q-mb-sm">เปรียบเทียบงานแต่ละทีม / คันรถ</div>
                  <div class="team-chart-list">
                    <div v-for="team in dailySummary.teams" :key="team.teamName">
                      <div class="row items-center justify-between text-caption q-mb-2xs">
                        <span class="text-weight-bold text-grey-9">{{ team.teamName }}</span>
                        <span class="text-indigo-8 text-weight-bold">{{ team.totalJobs }} งาน</span>
                      </div>
                      <div class="bar-track">
                        <div class="bar-fill" :style="{ width: teamBarWidth(team.totalJobs) + '%' }" />
                      </div>
                    </div>
                  </div>
                </q-card-section>
              </q-card>
            </q-slide-transition>

            <div v-if="loading && rawRows.length === 0" class="state-box">
              <q-spinner color="indigo-8" size="2em" />
              <div class="text-caption text-grey-6 q-mt-sm">กำลังจัดกลุ่มข้อมูล...</div>
            </div>

            <q-card flat class="surface-card overflow-hidden" v-else-if="dailySummary.teams.length > 0">
              <div class="matrix-head">
                <div class="col-team">ทีม / คันรถ</div>
                <div class="col-num">รวม</div>
                <div class="col-num text-green-8">สด</div>
                <div class="col-num text-blue-8">โอน</div>
                <div class="col-num text-amber-9">บิล</div>
                <div class="col-act">ส่ง</div>
              </div>

              <div v-for="team in dailySummary.teams" :key="team.teamName" class="matrix-block">
                <div class="matrix-row" @click="toggleTeamExpand(team.teamName)">
                  <div class="col-team">
                    <div class="row items-center no-wrap q-gutter-2xs">
                      <q-icon
                        :name="expandedTeams.has(team.teamName) ? 'expand_less' : 'expand_more'"
                        size="18px"
                        color="indigo-8"
                      />
                      <span class="text-weight-bold text-grey-9 ellipsis">{{ team.teamName }}</span>
                    </div>
                  </div>
                  <div class="col-num text-weight-bold text-indigo-8">{{ team.totalJobs }}</div>
                  <div class="col-num" :class="team.cashCount ? 'text-green-8 text-weight-bold' : 'text-grey-4'">
                    {{ team.cashCount || '-' }}
                  </div>
                  <div class="col-num" :class="team.transferCount ? 'text-blue-8 text-weight-bold' : 'text-grey-4'">
                    {{ team.transferCount || '-' }}
                  </div>
                  <div class="col-num" :class="team.billCount ? 'text-amber-9 text-weight-bold' : 'text-grey-4'">
                    {{ team.billCount || '-' }}
                  </div>
                  <div class="col-act" @click.stop>
                    <q-btn flat dense round size="sm" color="indigo-8" icon="content_copy" @click="copyTeamSummary(team)">
                      <q-tooltip>ก็อปทีมนี้</q-tooltip>
                    </q-btn>
                  </div>
                </div>

                <q-slide-transition>
                  <div v-show="expandedTeams.has(team.teamName)" class="matrix-detail">
                    <div v-for="(job, jIdx) in team.jobs" :key="job.__index" class="team-job-line">
                      <div class="row items-start justify-between no-wrap">
                        <div class="text-body2 text-grey-9 col q-pr-sm">
                          <strong>{{ jIdx + 1 }}.</strong> {{ job['ชื่อลูกค้า/บริษัท'] || '-' }}
                          <span v-if="job['สถานที่']" class="text-grey-6">({{ job['สถานที่'] }})</span>
                        </div>
                        <span class="pay-badge shrink-0" :class="getPaymentBadgeClass(job['การชำระเงิน'])">
                          {{ job['การชำระเงิน'] || 'ไม่ระบุ' }}
                        </span>
                      </div>
                      <div v-if="job['ประเภทบริการ']" class="text-caption text-grey-6 q-pl-md">
                        {{ job['ประเภทบริการ'] }}
                      </div>
                    </div>
                  </div>
                </q-slide-transition>
              </div>
            </q-card>

            <div v-else class="state-box text-grey-6">
              {{ emptyNoticeMessage || 'ยังไม่มีข้อมูลงาน' }}
            </div>
          </div>

          <!-- ==================== หน้า 3: ค้นหางาน ==================== -->
          <div v-else>
            <q-card flat class="surface-card q-mb-md">
              <q-card-section class="q-py-sm">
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
              </q-card-section>
            </q-card>

            <div class="row items-center justify-between q-mb-xs q-px-xs">
              <div class="text-body2 text-weight-bold text-grey-9">
                พบข้อมูล <span class="text-teal-8">{{ searchResults.length }}</span> รายการ
              </div>
              <div class="text-caption text-grey-6" v-if="searchResults.length > searchDisplayLimit">
                แสดง {{ visibleSearchResults.length }} / {{ searchResults.length }}
              </div>
            </div>

            <div v-if="loading && rawRows.length === 0" class="state-box">
              <q-spinner color="teal-8" size="2em" />
              <div class="text-caption text-grey-6 q-mt-sm">กำลังค้นหาข้อมูล...</div>
            </div>

            <div v-else-if="visibleSearchResults.length > 0" class="q-gutter-sm">
              <div v-for="(row, idx) in visibleSearchResults" :key="row.__index" class="job-item-card job-search">
                <div class="row items-center justify-between q-mb-xs">
                  <span class="job-meta text-teal-8">#{{ idx + 1 }} • {{ row.__displayDate }}</span>
                  <span class="pay-badge" :class="getPaymentBadgeClass(row['การชำระเงิน'])">
                    {{ row['การชำระเงิน'] || 'ไม่ระบุ' }}
                  </span>
                </div>
                <div class="job-customer">{{ row['ชื่อลูกค้า/บริษัท'] || '-' }}</div>
                <div class="job-details">
                  <div v-if="row['ประเภทบริการ']">
                    <span class="detail-label">บริการ:</span>
                    <span class="text-teal-8 text-weight-bold">{{ row['ประเภทบริการ'] }}</span>
                  </div>
                  <div v-if="row['สถานที่']"><span class="detail-label">สถานที่:</span> {{ row['สถานที่'] }}</div>
                  <div><span class="detail-label">ทีมงาน:</span> <strong>{{ row.__team }}</strong></div>
                  <div v-if="row['เบอร์โทร']">
                    <span class="detail-label">โทร:</span>
                    <a :href="`tel:${row['เบอร์โทร']}`" class="phone-link">{{ row['เบอร์โทร'] }}</a>
                  </div>
                  <div v-if="row['หมายเหตุ']"><span class="detail-label">หมายเหตุ:</span> {{ row['หมายเหตุ'] }}</div>
                </div>
              </div>

              <div class="text-center q-pt-sm q-pb-md" v-if="searchResults.length > searchDisplayLimit">
                <q-btn
                  outline
                  rounded
                  no-caps
                  color="teal-8"
                  :label="`แสดงเพิ่ม (${searchResults.length - searchDisplayLimit} รายการ)`"
                  @click="searchDisplayLimit += 20"
                />
              </div>
            </div>

            <div v-else class="state-box text-grey-6">
              {{ emptyNoticeMessage || 'ไม่พบข้อมูลที่ตรงกับคำค้นหา' }}
            </div>
          </div>

        </div>
      </q-page>
    </q-page-container>

    <!-- แถบนำทางด้านล่าง -->
    <q-footer bordered class="bg-white text-grey-8 bottom-nav-footer">
      <q-tabs
        v-model="activeTab"
        dense
        no-caps
        align="justify"
        active-color="primary"
        indicator-color="transparent"
        class="bottom-tabs"
      >
        <q-tab name="accounting" class="bottom-tab" :class="{ 'is-active-blue': activeTab === 'accounting' }">
          <q-icon name="assessment" size="22px" />
          <div class="bottom-label">บัญชี</div>
        </q-tab>
        <q-tab name="daily" class="bottom-tab" :class="{ 'is-active-indigo': activeTab === 'daily' }">
          <q-icon name="local_shipping" size="22px" />
          <div class="bottom-label">รายวัน·ทีม</div>
        </q-tab>
        <q-tab name="search" class="bottom-tab" :class="{ 'is-active-teal': activeTab === 'search' }">
          <q-icon name="search" size="22px" />
          <div class="bottom-label">ค้นหางาน</div>
        </q-tab>
      </q-tabs>
    </q-footer>
  </q-layout>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useQuasar, copyToClipboard } from 'quasar'

const $q = useQuasar()

const GAS_WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbw7aW2EhPOcZM38f-l9UCEemfat4eq_jXYV5E7Tw0XgX3Hk2dLotN8EU9k4lE139ZoKjg/exec'

const KNOWN_STAFF_LIST = [
  'ตะวัน', 'อาร์ม', 'โอ๊บ', 'ปาล์ม', 'ต้น', 'แมน', 'เอ', 'จอม', 'ออฟฟิศ', 'นายหัว'
]

const FOLLOW_UP_NOTE_KEYWORDS = ['รอโอน', 'รอวางบิล', 'ใบวางบิล', 'นายหัวเคลีย']

const THAI_MONTH_MAP = {
  'ม.ค.': 1, 'มกราคม': 1,
  'ก.พ.': 2, 'กุมภาพันธ์': 2,
  'มี.ค.': 3, 'มีนาคม': 3,
  'เม.ย.': 4, 'เมษายน': 4,
  'พ.ค.': 5, 'พฤษภาคม': 5,
  'มิ.ย.': 6, 'มิถุนายน': 6,
  'ก.ค.': 7, 'กรกฎาคม': 7,
  'ส.ค.': 8, 'สิงหาคม': 8,
  'ก.ย.': 9, 'กันยายน': 9,
  'ต.ค.': 10, 'ตุลาคม': 10,
  'พ.ย.': 11, 'พฤศจิกายน': 11,
  'ธ.ค.': 12, 'ธันวาคม': 12
}

const CACHE_TTL_MS = 5 * 60 * 1000
const INITIAL_LIMIT = 20

const activeTab = ref('accounting')
const shiftMode = ref('day')
const monthOptions = ref([])
const selectedSheet = ref('')
const selectedYear = ref('')
const isYearAllMode = ref(false)
const selectedEmptyMonth = ref(null)
const emptyNoticeMessage = ref('')
const currentSheetTitle = ref('')
const rawRows = ref([])
const nightRawRows = ref([])
const nightSelectedMonth = ref(null)
const loading = ref(false)

const selectedStaff = ref(null)
const selectedPayment = ref(null)
const staffFilterOptions = ref([])
const displayLimit = ref(INITIAL_LIMIT)
const showAllDays = ref(false)

const selectedDailyDate = ref('')
const showCharts = ref(false)
const expandedTeams = reactive(new Set())

const searchKeyword = ref('')
const searchDisplayLimit = ref(INITIAL_LIMIT)

function normalizeYearToCE(yrNum) {
  if (yrNum >= 2400) return yrNum - 543
  if (yrNum >= 50 && yrNum <= 99) return yrNum + 2500 - 543
  return yrNum
}

function parseSheetDescriptor(name) {
  const str = String(name || '').trim()
  const isNight = /กลางคืน|night/i.test(str)
  const isSummary = /รวม/.test(str)

  let month = null
  const monthMatch = str.match(/เดือน\s*0?(\d{1,2})/)
  if (monthMatch) {
    const m = parseInt(monthMatch[1], 10)
    if (m >= 1 && m <= 12) month = m
  } else {
    for (const [label, m] of Object.entries(THAI_MONTH_MAP)) {
      if (str.includes(label)) {
        month = m
        break
      }
    }
    if (month === null) {
      const ymMatch = str.match(/(?:202\d|25[6-8]\d)[-/_]0?(\d{1,2})(?!\d)/)
      if (ymMatch) {
        const m = parseInt(ymMatch[1], 10)
        if (m >= 1 && m <= 12) month = m
      }
    }
    if (month === null) {
      const myMatch = str.match(/(?:^|[^\d])0?(\d{1,2})\s*[/-]\s*(?:25)?(6\d|7\d|8\d)/)
      if (myMatch) {
        const m = parseInt(myMatch[1], 10)
        if (m >= 1 && m <= 12) month = m
      }
    }
  }

  let year = ''
  const beMatch = str.match(/25(6\d|7\d|8\d)/)
  const ceMatch = str.match(/\b(202\d)\b/)
  if (beMatch) {
    year = beMatch[1]
  } else if (ceMatch) {
    year = String((parseInt(ceMatch[1], 10) + 543) % 100)
  } else {
    const shortMatches = str.match(/(?:^|[^\d])(6\d|7\d|8\d)(?!\d)/g)
    if (shortMatches && shortMatches.length > 0) {
      year = shortMatches[shortMatches.length - 1].replace(/[^\d]/g, '')
    }
  }

  return { name: str, isNight, isSummary, month, year }
}

const parsedSheets = computed(() => monthOptions.value.map(parseSheetDescriptor))
const daySheets = computed(() => parsedSheets.value.filter((s) => !s.isNight))
const nightSheets = computed(() => parsedSheets.value.filter((s) => s.isNight))
const nightSheetName = computed(() => nightSheets.value[0]?.name || '')

const nightIndexedRows = computed(() => {
  return nightRawRows.value.map((r, idx) => {
    const drivers = extractNames(r['คนขับรถ'])
    const staffs = extractNames(r['พนักงาน'])
    const dateKey = normalizeDateKey(r['วันที่ทำงาน']) || 'ไม่ระบุวันที่'
    const searchBlob = [
      r['ประเภทบริการ'], r['สถานที่'], r['ชื่อลูกค้า/บริษัท'],
      r['คนขับรถ'], r['พนักงาน'], r['หมายเหตุ']
    ].filter(Boolean).join(' ').toLowerCase()

    return {
      ...r,
      __index: idx,
      __drivers: drivers,
      __staffs: staffs,
      __dateKey: dateKey,
      __displayDate: formatDisplayDate(r['วันที่ทำงาน']),
      __team: formatTeamText(r),
      __payType: classifyPayment(r['การชำระเงิน']),
      __searchBlob: searchBlob
    }
  })
})

const nightYearMonthIndex = computed(() => {
  const yearSet = new Set()
  const monthMap = {}

  nightIndexedRows.value.forEach((row) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.__dateKey)) return
    const [yStr, mStr] = row.__dateKey.split('-')
    const ceYear = parseInt(yStr, 10)
    const month = parseInt(mStr, 10)
    const thaiShortYear = String((ceYear + 543) % 100).padStart(2, '0')

    yearSet.add(thaiShortYear)
    if (!monthMap[thaiShortYear]) monthMap[thaiShortYear] = {}
    monthMap[thaiShortYear][month] = true
  })

  return { yearSet, monthMap }
})

const modeDataYearsSet = computed(() => {
  if (shiftMode.value === 'night') return nightYearMonthIndex.value.yearSet
  const set = new Set()
  daySheets.value.forEach((s) => {
    if (s.year) set.add(s.year)
  })
  return set
})

const activeYearChipList = computed(() => {
  const nums = Array.from(modeDataYearsSet.value)
    .map((y) => parseInt(y, 10))
    .filter((n) => !isNaN(n))

  const baseMax = nums.length > 0 ? Math.max(...nums) : 69
  const baseMin = nums.length > 0 ? Math.min(...nums) : 69

  const list = []
  for (let y = baseMax + 2; y >= baseMin; y--) {
    const code = String(y)
    list.push({ year: code, hasData: modeDataYearsSet.value.has(code) })
  }
  return list
})

const activeYearMonthMap = computed(() => {
  if (shiftMode.value === 'night') {
    const result = {}
    const src = nightYearMonthIndex.value.monthMap
    Object.keys(src).forEach((yr) => {
      result[yr] = {}
      Object.keys(src[yr]).forEach((m) => {
        result[yr][Number(m)] = `night:${yr}-${m}`
      })
    })
    return result
  }

  const map = {}
  daySheets.value.forEach((s) => {
    if (s.isSummary) return
    if (s.year && s.month) {
      if (!map[s.year]) map[s.year] = {}
      map[s.year][s.month] = s.name
    }
  })
  return map
})

const currentYearSummarySheets = computed(() => {
  if (shiftMode.value === 'night' || !selectedYear.value) return []
  return daySheets.value
    .filter((s) => s.year === selectedYear.value && s.isSummary)
    .map((s) => ({ name: s.name, shortLabel: `รวม ${s.year}` }))
})

function syncModeFromSheet(sheetName) {
  const desc = parseSheetDescriptor(sheetName)
  shiftMode.value = desc.isNight ? 'night' : 'day'
  if (!desc.isNight && desc.year) {
    selectedYear.value = desc.year
    return
  }
  const firstWithData = activeYearChipList.value.find((y) => y.hasData)
  if (firstWithData) selectedYear.value = firstWithData.year
}

async function fetchNightMasterRows(force = false) {
  const targetName = nightSheetName.value
  if (!targetName) return
  const cacheKey = `gas_sheet_data_${targetName}`

  const cached = !force ? readCache(cacheKey) : null
  if (cached) {
    nightRawRows.value = cached.rows || []
    return
  }

  loading.value = true
  try {
    const url = `${GAS_WEB_APP_URL}?action=getData&sheet=${encodeURIComponent(targetName)}`
    const res = await fetch(url)
    const data = await res.json()
    if (data.error) throw new Error(data.error)

    nightRawRows.value = data.rows || []
    writeCache(cacheKey, { sheet: data.sheet || targetName, rows: nightRawRows.value })
  } catch (err) {
    $q.notify({ type: 'negative', message: `ดึงข้อมูลกลางคืนไม่สำเร็จ: ${err.message || err}` })
  } finally {
    loading.value = false
  }
}

function applyNightFilter(yr, monthNum) {
  isYearAllMode.value = false
  selectedYear.value = yr
  nightSelectedMonth.value = monthNum
  selectedEmptyMonth.value = null
  emptyNoticeMessage.value = ''
  selectedDailyDate.value = ''
  selectedStaff.value = null
  selectedPayment.value = null

  const filtered = nightRawRows.value.filter((r) => {
    const key = normalizeDateKey(r['วันที่ทำงาน'])
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false
    const [yStr, mStr] = key.split('-')
    const thaiShortYear = String((parseInt(yStr, 10) + 543) % 100).padStart(2, '0')
    return thaiShortYear === yr && parseInt(mStr, 10) === monthNum
  })

  currentSheetTitle.value = `${nightSheetName.value} (${monthNum}/${yr})`
  rawRows.value = filtered
  staffFilterOptions.value = allStaffNames.value
}

async function loadAllDayYearRows(yr) {
  const sheetsOfYear = daySheets.value.filter((s) => s.year === yr && !s.isSummary)
  const targetSheets = sheetsOfYear.length > 0
    ? sheetsOfYear
    : daySheets.value.filter((s) => s.year === yr)

  if (targetSheets.length === 0) {
    rawRows.value = []
    emptyNoticeMessage.value = 'ไม่มีข้อมูล'
    return
  }

  loading.value = true
  selectedSheet.value = ''
  nightSelectedMonth.value = null
  selectedEmptyMonth.value = null
  emptyNoticeMessage.value = ''
  selectedDailyDate.value = ''
  selectedStaff.value = null
  selectedPayment.value = null
  currentSheetTitle.value = `ทั้งหมดปี ${yr}`

  try {
    const results = await Promise.all(
      targetSheets.map(async (s) => {
        const cacheKey = `gas_sheet_data_${s.name}`
        const cached = readCache(cacheKey)
        if (cached) return cached.rows || []

        const url = `${GAS_WEB_APP_URL}?action=getData&sheet=${encodeURIComponent(s.name)}`
        const res = await fetch(url)
        const data = await res.json()
        if (data.error) throw new Error(data.error)
        const rows = data.rows || []
        writeCache(cacheKey, { sheet: data.sheet || s.name, rows })
        return rows
      })
    )

    rawRows.value = results.flat()
    staffFilterOptions.value = allStaffNames.value
  } catch (err) {
    $q.notify({ type: 'negative', message: `โหลดข้อมูลทั้งปีไม่สำเร็จ: ${err.message || err}` })
  } finally {
    loading.value = false
  }
}

function loadAllNightYearRows(yr) {
  isYearAllMode.value = true
  nightSelectedMonth.value = null
  selectedEmptyMonth.value = null
  emptyNoticeMessage.value = ''
  selectedDailyDate.value = ''
  selectedStaff.value = null
  selectedPayment.value = null

  const filtered = nightRawRows.value.filter((r) => {
    const key = normalizeDateKey(r['วันที่ทำงาน'])
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false
    const [yStr] = key.split('-')
    const thaiShortYear = String((parseInt(yStr, 10) + 543) % 100).padStart(2, '0')
    return thaiShortYear === yr
  })

  currentSheetTitle.value = `${nightSheetName.value} (ทั้งหมดปี ${yr})`
  rawRows.value = filtered
  staffFilterOptions.value = allStaffNames.value
}

async function selectShift(mode) {
  shiftMode.value = mode
  isYearAllMode.value = false
  selectedEmptyMonth.value = null
  emptyNoticeMessage.value = ''
  selectedDailyDate.value = ''

  if (mode === 'night') {
    if (!nightSheetName.value) {
      selectedSheet.value = ''
      rawRows.value = []
      emptyNoticeMessage.value = 'ไม่มีข้อมูล'
      return
    }
    selectedSheet.value = nightSheetName.value
    await fetchNightMasterRows(false)

    const years = Array.from(nightYearMonthIndex.value.yearSet).sort((a, b) => b.localeCompare(a))
    const yr = years.includes(selectedYear.value) ? selectedYear.value : years[0]
    if (!yr) {
      rawRows.value = []
      emptyNoticeMessage.value = 'ไม่มีข้อมูล'
      return
    }

    const months = Object.keys(nightYearMonthIndex.value.monthMap[yr] || {})
      .map((n) => parseInt(n, 10))
      .sort((a, b) => b - a)
    const m = months[0]
    if (m) {
      applyNightFilter(yr, m)
    } else {
      selectedYear.value = yr
      rawRows.value = nightRawRows.value
      currentSheetTitle.value = nightSheetName.value
    }
    return
  }

  nightSelectedMonth.value = null
  const targetSheets = daySheets.value
  if (targetSheets.length === 0) {
    selectedSheet.value = ''
    rawRows.value = []
    emptyNoticeMessage.value = 'ไม่มีข้อมูล'
    return
  }

  const currentValidYear = modeDataYearsSet.value.has(selectedYear.value)
    ? selectedYear.value
    : Array.from(modeDataYearsSet.value)[0]

  if (currentValidYear) selectedYear.value = currentValidYear

  const matchingYearSheets = targetSheets.filter((s) => s.year === currentValidYear)
  const pool = matchingYearSheets.length > 0 ? matchingYearSheets : targetSheets
  const withMonth = pool.filter((s) => s.month !== null).sort((a, b) => b.month - a.month)
  selectSheet((withMonth[0] || pool[0]).name)
}

function onYearClick(yrItem) {
  const isSameYear = selectedYear.value === yrItem.year
  selectedYear.value = yrItem.year
  selectedEmptyMonth.value = null

  if (!yrItem.hasData) {
    isYearAllMode.value = false
    selectedSheet.value = ''
    nightSelectedMonth.value = null
    currentSheetTitle.value = `ปี ${yrItem.year}`
    rawRows.value = []
    selectedDailyDate.value = ''
    emptyNoticeMessage.value = 'ไม่มีข้อมูล'
    return
  }

  if (isSameYear && !isYearAllMode.value) {
    isYearAllMode.value = true
    if (shiftMode.value === 'night') {
      loadAllNightYearRows(yrItem.year)
    } else {
      loadAllDayYearRows(yrItem.year)
    }
    return
  }

  isYearAllMode.value = false
  emptyNoticeMessage.value = ''
  if (shiftMode.value === 'night') {
    const months = Object.keys(nightYearMonthIndex.value.monthMap[yrItem.year] || {})
      .map((n) => parseInt(n, 10))
      .sort((a, b) => b - a)
    if (months.length > 0) {
      applyNightFilter(yrItem.year, months[0])
    } else {
      rawRows.value = []
      emptyNoticeMessage.value = 'ไม่มีข้อมูล'
    }
    return
  }
  selectYear(yrItem.year)
}

function onMonthClick(m) {
  isYearAllMode.value = false
  const sheetName = activeYearMonthMap.value[selectedYear.value]?.[m]
  if (!sheetName) {
    selectedEmptyMonth.value = m
    nightSelectedMonth.value = null
    selectedSheet.value = ''
    currentSheetTitle.value = `เดือน ${m} / ${selectedYear.value}`
    rawRows.value = []
    selectedDailyDate.value = ''
    emptyNoticeMessage.value = 'ไม่มีข้อมูล'
    return
  }

  if (shiftMode.value === 'night') {
    applyNightFilter(selectedYear.value, m)
    return
  }

  selectedEmptyMonth.value = null
  emptyNoticeMessage.value = ''
  selectSheet(sheetName)
}

function selectYear(yr) {
  selectedYear.value = yr
  isYearAllMode.value = false
  selectedEmptyMonth.value = null
  emptyNoticeMessage.value = ''

  const yearSheets = daySheets.value.filter((s) => s.year === yr)
  if (yearSheets.length === 0) return

  const summary = yearSheets.find((s) => s.isSummary)
  if (summary) {
    selectSheet(summary.name)
    return
  }

  const withMonth = yearSheets.filter((s) => s.month !== null).sort((a, b) => b.month - a.month)
  selectSheet((withMonth[0] || yearSheets[0]).name)
}

function selectSheet(sheetName) {
  if (!sheetName) return
  isYearAllMode.value = false
  selectedEmptyMonth.value = null
  emptyNoticeMessage.value = ''
  selectedSheet.value = sheetName
  selectedDailyDate.value = ''
  fetchSheetData(false)
}

async function refreshCurrentMode() {
  try {
    sessionStorage.removeItem('gas_sheets_list')
    if (selectedSheet.value) {
      sessionStorage.removeItem(`gas_sheet_data_${selectedSheet.value}`)
    }
    if (nightSheetName.value) {
      sessionStorage.removeItem(`gas_sheet_data_${nightSheetName.value}`)
    }
  } catch {
    // ข้ามเมื่อเข้าถึง sessionStorage ไม่ได้
  }
  emptyNoticeMessage.value = ''
  selectedEmptyMonth.value = null

  if (shiftMode.value === 'night') {
    await fetchNightMasterRows(true)
    const years = Array.from(nightYearMonthIndex.value.yearSet).sort((a, b) => b.localeCompare(a))
    const yr = years.includes(selectedYear.value) ? selectedYear.value : years[0]
    if (yr) {
      if (isYearAllMode.value) {
        loadAllNightYearRows(yr)
      } else {
        const months = Object.keys(nightYearMonthIndex.value.monthMap[yr] || {})
          .map((n) => parseInt(n, 10))
          .sort((a, b) => b - a)
        const targetMonth = nightSelectedMonth.value && months.includes(nightSelectedMonth.value)
          ? nightSelectedMonth.value
          : months[0]
        if (targetMonth) applyNightFilter(yr, targetMonth)
      }
    }
    return
  }

  if (isYearAllMode.value && selectedYear.value) {
    await loadAllDayYearRows(selectedYear.value)
    return
  }

  if (!selectedSheet.value && daySheets.value.length > 0) {
    const target =
      daySheets.value.find((s) => s.year === selectedYear.value && s.month === 12) ||
      daySheets.value.find((s) => s.year === selectedYear.value) ||
      daySheets.value[0]
    selectedSheet.value = target.name
  }
  fetchSheetData(true)
}

function onCalendarCellClick(cell) {
  if (!cell || !cell.day) return
  if (cell.count > 0) {
    selectedDailyDate.value = cell.dateKey
  } else {
    $q.notify({ type: 'info', message: `วันที่ ${cell.day} ไม่มีข้อมูลงาน` })
  }
}

function toLocalIsoDate(dateObj) {
  const y = dateObj.getFullYear()
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const todayKey = computed(() => toLocalIsoDate(new Date()))
const yesterdayKey = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return toLocalIsoDate(d)
})

function hasDateKey(key) {
  return availableDateOptions.value.some((o) => o.value === key)
}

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
  const raw = String(val).trim()
  if (!raw || raw === '-') return ''

  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    const dt = new Date(raw)
    if (!isNaN(dt.getTime())) {
      const bkk = new Date(dt.getTime() + 7 * 60 * 60 * 1000)
      const y = bkk.getUTCFullYear()
      const m = String(bkk.getUTCMonth() + 1).padStart(2, '0')
      const d = String(bkk.getUTCDate()).padStart(2, '0')
      return `${y}-${m}-${d}`
    }
  }

  const isoMatch = raw.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
  if (isoMatch) {
    const y = normalizeYearToCE(parseInt(isoMatch[1], 10))
    const m = String(parseInt(isoMatch[2], 10)).padStart(2, '0')
    const d = String(parseInt(isoMatch[3], 10)).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const dmyMatch = raw.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/)
  if (dmyMatch) {
    const d = String(parseInt(dmyMatch[1], 10)).padStart(2, '0')
    const m = String(parseInt(dmyMatch[2], 10)).padStart(2, '0')
    const y = normalizeYearToCE(parseInt(dmyMatch[3], 10))
    return `${y}-${m}-${d}`
  }

  for (const [label, monthNum] of Object.entries(THAI_MONTH_MAP)) {
    if (raw.includes(label)) {
      const dayMatch = raw.match(/(?:^|[^\d])(\d{1,2})(?!\d)/)
      if (dayMatch) {
        const d = String(parseInt(dayMatch[1], 10)).padStart(2, '0')
        const m = String(monthNum).padStart(2, '0')
        const yrMatch = raw.match(/(25\d{2}|20\d{2}|[5-8]\d)/)
        const desc = parseSheetDescriptor(selectedSheet.value)
        const yrRaw = yrMatch ? parseInt(yrMatch[1], 10) : parseInt(desc.year || '69', 10)
        const y = normalizeYearToCE(yrRaw)
        return `${y}-${m}-${d}`
      }
    }
  }

  const dateObj = new Date(raw)
  if (!isNaN(dateObj.getTime())) {
    return toLocalIsoDate(dateObj)
  }
  return ''
}

function formatDisplayDate(val) {
  const key = normalizeDateKey(val)
  if (key) {
    const [y, m, d] = key.split('-')
    return `${d}/${m}/${y}`
  }
  return val ? String(val).trim() : '-'
}

function formatShortDateFromKey(isoOrStr) {
  if (!isoOrStr) return '-'
  const parts = String(isoOrStr).split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`
  return formatDisplayDate(isoOrStr)
}

function formatThaiDateFull(isoOrStr) {
  if (!isoOrStr) return '-'
  if (isoOrStr === 'ไม่ระบุวันที่') return 'ไม่ระบุวันที่'
  const parts = String(isoOrStr).split('-')
  if (parts.length === 3) {
    const d = parseInt(parts[2], 10)
    const m = parseInt(parts[1], 10)
    const y = parseInt(parts[0], 10)
    const thaiYear = y < 2400 ? y + 543 : y
    return `${d}/${m}/${String(thaiYear).slice(-2)}`
  }
  return isoOrStr
}

function formatTeamText(row) {
  const driver = String(row['คนขับรถ'] || '').trim()
  const staff = String(row['พนักงาน'] || '').trim()
  if (driver && staff) return `${driver} / ${staff}`
  return driver || staff || 'ไม่ระบุทีม'
}

function classifyPayment(method) {
  const text = String(method || '').toLowerCase()
  if (text.includes('สด')) return 'cash'
  if (text.includes('โอน') || text.includes('สลิป')) return 'transfer'
  if (text.includes('วางบิล') || text.includes('เครดิต') || text.includes('บิล')) return 'bill'
  return 'other'
}

function getPaymentBadgeClass(method) {
  const type = classifyPayment(method)
  if (type === 'cash') return 'badge-cash'
  if (type === 'transfer') return 'badge-transfer'
  if (type === 'bill') return 'badge-bill'
  return 'badge-other'
}

const indexedRows = computed(() => {
  return rawRows.value.map((r, idx) => {
    const drivers = extractNames(r['คนขับรถ'])
    const staffs = extractNames(r['พนักงาน'])
    const dateKey = normalizeDateKey(r['วันที่ทำงาน']) || 'ไม่ระบุวันที่'
    const searchBlob = [
      r['ประเภทบริการ'], r['สถานที่'], r['ชื่อลูกค้า/บริษัท'],
      r['คนขับรถ'], r['พนักงาน'], r['หมายเหตุ']
    ].filter(Boolean).join(' ').toLowerCase()

    return {
      ...r,
      __index: idx,
      __drivers: drivers,
      __staffs: staffs,
      __dateKey: dateKey,
      __displayDate: formatDisplayDate(r['วันที่ทำงาน']),
      __team: formatTeamText(r),
      __payType: classifyPayment(r['การชำระเงิน']),
      __searchBlob: searchBlob
    }
  })
})

const unparsedDateCount = computed(() =>
  indexedRows.value.filter((r) => r.__dateKey === 'ไม่ระบุวันที่').length
)

const allStaffNames = computed(() => {
  const foundSet = new Set()
  indexedRows.value.forEach((row) => {
    row.__drivers.forEach((n) => foundSet.add(n))
    row.__staffs.forEach((n) => foundSet.add(n))
  })
  const ordered = KNOWN_STAFF_LIST.filter((name) => foundSet.has(name))
  const others = Array.from(foundSet).filter((name) => !KNOWN_STAFF_LIST.includes(name)).sort((a, b) => a.localeCompare(b, 'th'))
  return [...ordered, ...others]
})

const staffOptions = computed(() => (staffFilterOptions.value.length > 0 ? staffFilterOptions.value : allStaffNames.value))

function filterStaff(val, update) {
  update(() => {
    if (!val) { staffFilterOptions.value = allStaffNames.value; return }
    const needle = val.toLowerCase()
    staffFilterOptions.value = allStaffNames.value.filter((v) => v.toLowerCase().includes(needle))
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
    if (staffTarget && !row.__drivers.includes(staffTarget) && !row.__staffs.includes(staffTarget)) return false
    if (payTarget && String(row['การชำระเงิน'] || '').trim() !== payTarget) return false
    return true
  })
})

watch([selectedStaff, selectedPayment, selectedSheet], () => {
  displayLimit.value = INITIAL_LIMIT
  showAllDays.value = false
  searchDisplayLimit.value = INITIAL_LIMIT
})

watch(selectedDailyDate, () => { expandedTeams.clear() })

const visibleRows = computed(() => filteredRows.value.slice(0, displayLimit.value))

const summaryStats = computed(() => {
  const rows = filteredRows.value
  const map = new Map()
  for (let i = 0; i < rows.length; i++) {
    const d = rows[i].__dateKey
    map.set(d, (map.get(d) || 0) + 1)
  }
  const daysList = Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0])).map(([date, count]) => ({
    date, label: formatShortDateFromKey(date), count
  }))
  const jobCount = rows.length
  const avgPerDay = (jobCount / Math.max(daysList.length, 1)).toFixed(1)
  return { jobCount, daysList, avgPerDay }
})

const visibleDaysList = computed(() => (showAllDays.value ? summaryStats.value.daysList : summaryStats.value.daysList.slice(0, 7)))

const availableDateOptions = computed(() => {
  const map = new Map()
  indexedRows.value.forEach((row) => map.set(row.__dateKey, (map.get(row.__dateKey) || 0) + 1))
  return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0])).map(([dateKey, count]) => ({
    label: `${formatThaiDateFull(dateKey)} (${count} งาน)`,
    value: dateKey,
    count
  }))
})

const calendarYearMonth = computed(() => {
  if (selectedDailyDate.value && /^\d{4}-\d{2}-\d{2}$/.test(selectedDailyDate.value)) {
    const [y, m] = selectedDailyDate.value.split('-').map((n) => parseInt(n, 10))
    return { year: y, month: m }
  }

  const firstKey = availableDateOptions.value.find((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.value))?.value
  if (firstKey) {
    const [y, m] = firstKey.split('-').map((n) => parseInt(n, 10))
    return { year: y, month: m }
  }

  if (shiftMode.value === 'night' && selectedYear.value && nightSelectedMonth.value) {
    return {
      year: normalizeYearToCE(parseInt(selectedYear.value, 10)),
      month: nightSelectedMonth.value
    }
  }

  const desc = parseSheetDescriptor(selectedSheet.value)
  if (desc.year && desc.month) {
    const ceYear = normalizeYearToCE(parseInt(desc.year, 10))
    return { year: ceYear, month: desc.month }
  }
  return null
})

const calendarMonthLabel = computed(() => {
  const ym = calendarYearMonth.value
  if (!ym) return ''
  const thaiYear = ym.year < 2400 ? ym.year + 543 : ym.year
  return `เดือน ${ym.month} / ${thaiYear}`
})

const calendarCells = computed(() => {
  const ym = calendarYearMonth.value
  if (!ym) return []

  const dateMap = new Map()
  availableDateOptions.value.forEach((d) => dateMap.set(d.value, d.count))

  const firstDayDow = new Date(ym.year, ym.month - 1, 1).getDay()
  const daysInMonth = new Date(ym.year, ym.month, 0).getDate()

  const cells = []
  for (let i = 0; i < firstDayDow; i++) cells.push({ day: null, dateKey: '', count: 0, dow: -1 })
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${ym.year}-${String(ym.month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const dow = new Date(ym.year, ym.month - 1, d).getDay()
    cells.push({ day: d, dateKey: key, count: dateMap.get(key) || 0, dow })
  }
  return cells
})

function jumpToDaily(dateKey) {
  selectedDailyDate.value = dateKey
  activeTab.value = 'daily'
}

function toggleTeamExpand(teamName) {
  if (expandedTeams.has(teamName)) expandedTeams.delete(teamName)
  else expandedTeams.add(teamName)
}

const dailySummary = computed(() => {
  const target = selectedDailyDate.value
  const targetRows = target
    ? indexedRows.value.filter((r) => r.__dateKey === target)
    : indexedRows.value

  const teamMap = new Map()
  let cashCount = 0, transferCount = 0, billCount = 0, otherCount = 0

  targetRows.forEach((row) => {
    if (row.__payType === 'cash') cashCount++
    else if (row.__payType === 'transfer') transferCount++
    else if (row.__payType === 'bill') billCount++
    else otherCount++

    const key = row.__team || 'ไม่ระบุทีม'
    if (!teamMap.has(key)) {
      teamMap.set(key, { teamName: key, totalJobs: 0, cashCount: 0, transferCount: 0, billCount: 0, otherCount: 0, jobs: [] })
    }
    const t = teamMap.get(key)
    t.totalJobs++
    if (row.__payType === 'cash') t.cashCount++
    else if (row.__payType === 'transfer') t.transferCount++
    else if (row.__payType === 'bill') t.billCount++
    else t.otherCount++
    t.jobs.push(row)
  })

  const teams = Array.from(teamMap.values()).sort((a, b) => b.totalJobs - a.totalJobs)
  return { totalJobs: targetRows.length, cashCount, transferCount, billCount, otherCount, teams }
})

const paymentRatio = computed(() => {
  const total = Math.max(dailySummary.value.totalJobs, 1)
  return {
    cash: Math.round((dailySummary.value.cashCount / total) * 100),
    transfer: Math.round((dailySummary.value.transferCount / total) * 100),
    bill: Math.round((dailySummary.value.billCount / total) * 100),
    other: Math.round((dailySummary.value.otherCount / total) * 100)
  }
})

const maxTeamJobs = computed(() => Math.max(...dailySummary.value.teams.map((t) => t.totalJobs), 1))
function teamBarWidth(count) { return Math.max(Math.round((count / maxTeamJobs.value) * 100), 8) }

function hasFollowUpNote(job) {
  const note = String(job['หมายเหตุ'] || '').trim()
  return FOLLOW_UP_NOTE_KEYWORDS.some((kw) => note.includes(kw))
}

function formatJobWithNote(job, teamName) {
  const customer = String(job['ชื่อลูกค้า/บริษัท'] || '-').trim()
  const place = String(job['สถานที่'] || '').trim()
  const pay = String(job['การชำระเงิน'] || 'อื่นๆ').trim()
  const note = String(job['หมายเหตุ'] || '').trim()
  const placePart = place ? ` — ${place}` : ''
  const notePart = note ? ` | หมายเหตุ: ${note}` : ' | หมายเหตุ: -'
  return `• [${teamName}] ${customer}${placePart} (${pay})${notePart}`
}

function buildJobsBreakdownSection(jobsList, teamNameFallback = '') {
  const transferJobs = []
  const billJobs = []
  const otherJobs = []
  const noteAlertJobs = []

  jobsList.forEach((job) => {
    const teamName = teamNameFallback || job.__team || 'ไม่ระบุทีม'
    const payType = job.__payType || classifyPayment(job['การชำระเงิน'])
    const line = formatJobWithNote(job, teamName)

    if (payType === 'transfer') transferJobs.push(line)
    else if (payType === 'bill') billJobs.push(line)
    else if (payType === 'cash') {
      if (hasFollowUpNote(job)) noteAlertJobs.push(line)
    } else {
      otherJobs.push(line)
    }
  })

  const sections = []
  if (transferJobs.length > 0) {
    sections.push(`💳 โอน / รอโอน (${transferJobs.length})\n${transferJobs.join('\n')}`)
  }
  if (billJobs.length > 0) {
    sections.push(`🧾 วางบิล (${billJobs.length})\n${billJobs.join('\n')}`)
  }
  if (otherJobs.length > 0) {
    sections.push(`🧩 อื่นๆ (${otherJobs.length})\n${otherJobs.join('\n')}`)
  }
  if (noteAlertJobs.length > 0) {
    sections.push(`⚠️ เงินสดแต่มีหมายเหตุติดตาม (${noteAlertJobs.length})\n${noteAlertJobs.join('\n')}`)
  }
  return sections.join('\n\n')
}

function formatPaySummaryParts(counts) {
  const parts = []
  if (counts.cashCount > 0) parts.push(`เงินสด ${counts.cashCount}`)
  if (counts.transferCount > 0) parts.push(`โอน ${counts.transferCount}`)
  if (counts.billCount > 0) parts.push(`วางบิล ${counts.billCount}`)
  if (counts.otherCount > 0) parts.push(`อื่นๆ ${counts.otherCount}`)
  return parts.join(' | ') || 'ไม่ระบุ'
}

function formatTeamCopyText(team, dateStr) {
  const payText = formatPaySummaryParts(team)
  const breakdown = buildJobsBreakdownSection(team.jobs, team.teamName)

  return [
    `สรุปงาน${dateStr}`,
    `รวมทั้งหมด: ${team.totalJobs} งาน (${payText})`,
    '━━━━━━━━━━━━━━',
    '',
    `🚚 ทีม: ${team.teamName} (${team.totalJobs} งาน)`,
    `• ${payText}`,
    ...(breakdown ? ['', breakdown] : [])
  ].join('\n')
}

function copyTeamSummary(team) {
  const dateStr = selectedDailyDate.value
    ? `วันที่ ${formatThaiDateFull(selectedDailyDate.value)}`
    : (currentSheetTitle.value || 'ทั้งหมด')

  copyToClipboard(formatTeamCopyText(team, dateStr)).then(() => {
    $q.notify({ type: 'positive', position: 'top', message: `คัดลอกสรุปทีม "${team.teamName}" แล้ว!` })
  })
}

function copyAllDailySummary() {
  const dateStr = selectedDailyDate.value
    ? `วันที่ ${formatThaiDateFull(selectedDailyDate.value)}`
    : (currentSheetTitle.value || 'ทั้งหมด')
  const s = dailySummary.value
  const totalPayText = formatPaySummaryParts(s)

  const teamBlocks = s.teams.map((t) => {
    const tPayText = formatPaySummaryParts(t)
    return `🚚 ทีม: ${t.teamName} (${t.totalJobs} งาน)\n• ${tPayText}`
  })

  const allJobs = []
  s.teams.forEach((t) => {
    t.jobs.forEach((job) => {
      allJobs.push({ ...job, __team: t.teamName })
    })
  })
  const breakdown = buildJobsBreakdownSection(allJobs)

  const output = [
    `สรุปงาน${dateStr}`,
    `รวมทั้งหมด: ${s.totalJobs} งาน (${totalPayText})`,
    '━━━━━━━━━━━━━━',
    '',
    teamBlocks.join('\n\n'),
    ...(breakdown ? ['', breakdown] : [])
  ].join('\n')

  copyToClipboard(output).then(() => {
    $q.notify({ type: 'positive', position: 'top', message: 'คัดลอกสรุปเรียบร้อยแล้ว!' })
  })
}

const searchResults = computed(() => {
  const kw = String(searchKeyword.value || '').trim().toLowerCase()
  if (!kw) return indexedRows.value
  return indexedRows.value.filter((row) => row.__searchBlob.includes(kw))
})

const visibleSearchResults = computed(() => searchResults.value.slice(0, searchDisplayLimit.value))

async function fetchSheetNames(force = false) {
  const cacheKey = 'gas_sheets_list'
  const cached = !force ? readCache(cacheKey) : null
  if (cached && cached.length > 0) {
    monthOptions.value = cached
    selectedSheet.value = cached[0]
    syncModeFromSheet(cached[0])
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
      syncModeFromSheet(data.sheets[0])
      await fetchSheetData(force)
    }
  } catch (err) {
    $q.notify({ type: 'negative', message: `โหลดรายชื่อชีทไม่สำเร็จ: ${err.message || err}` })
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
    if (data.error) throw new Error(data.error)

    currentSheetTitle.value = data.sheet || sheetName
    rawRows.value = data.rows || []
    staffFilterOptions.value = allStaffNames.value
    writeCache(cacheKey, { sheet: currentSheetTitle.value, rows: rawRows.value })
  } catch (err) {
    $q.notify({ type: 'negative', message: `ดึงข้อมูลไม่สำเร็จ: ${err.message || err}` })
  } finally {
    loading.value = false
  }
}

function ensureCuteThaiFont() {
  const id = 'cute-thai-font-link'
  if (document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700;800&family=Prompt:wght@500;600;700&display=swap'
  document.head.appendChild(link)
}

onMounted(() => {
  ensureCuteThaiFont()
  fetchSheetNames(false)
})
</script>

<style scoped>
.page-bg {
  background: linear-gradient(180deg, #fdf8f6 0%, #f5f7fb 100%);
  min-height: 100vh;
  font-family: 'Noto Sans Thai', 'Prompt', sans-serif;
  color: #3f4756;
}
.page-bottom-pad { padding-bottom: 84px !important; }
.flex-1 { flex: 1 1 auto; min-width: 0; }

.filter-row { display: flex; align-items: flex-start; gap: 8px; }
.filter-label { font-size: 12px; font-weight: 700; color: #7c8596; width: 42px; padding-top: 5px; flex-shrink: 0; }
.pt-border { border-top: 1px dashed #e9e4f0; padding-top: 8px; }

.filter-chip {
  border: 1px solid #e3e7f2;
  background: #fffdfb;
  color: #4b5565;
  font-size: 12px;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.filter-chip:hover { border-color: #c5d3ea; background: #f8faff; }
.filter-chip-sm { font-size: 11px; padding: 3px 10px; }

.chip-soft { background: #eef5fc; border-color: #cfe0f5; color: #4e79a7; }
.chip-soft-empty { background: #faf9fb; border-color: #eeeaf2; color: #cbd0dc; }
.chip-selected-empty { background: #ece8f3; border-color: #cfc6de; color: #6d657d; }

.chip-active-day, .chip-active-blue { background: #7aa5d2; border-color: #7aa5d2; color: #fff; }
.chip-active-night { background: #8c82c6; border-color: #8c82c6; color: #fff; }
.chip-active-navy { background: #6b8cae; border-color: #6b8cae; color: #fff; }
.chip-active-indigo { background: #8f87c9; border-color: #8f87c9; color: #fff; }

.month-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 4px; }
@media (max-width: 599px) { .month-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
.month-btn {
  border: 1px solid #e5e8f2;
  background: #fff;
  color: #4b5565;
  font-size: 12.5px;
  font-weight: 700;
  padding: 6px 0;
  border-radius: 11px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.month-btn-active { background: #8f87c9; border-color: #8f87c9; color: #fff; }
.month-btn-empty { background: #faf9fb; border-color: #eeeaf2; color: #cbd0dc; }
.month-btn-empty-selected { background: #ece8f3; border-color: #cfc6de; color: #6d657d; }

.empty-notice-bar {
  background: #faf5f7;
  border: 1px solid #eadce4;
  color: #7c6b75;
  font-size: 12.5px;
  font-weight: 700;
  padding: 6px 12px;
  border-radius: 12px;
}

.calendar-box {
  background: #fcfbfe;
  border: 1px solid #eae6f2;
  border-radius: 16px;
  padding: 10px;
}
.calendar-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-size: 11px;
  font-weight: 700;
  color: #8a92a6;
  margin-bottom: 4px;
}
.wd-sun { color: #e28a9d; }
.wd-sat { color: #7c89a6; }

.calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.cal-cell {
  min-height: 44px;
  border-radius: 11px;
  background: #fff;
  border: 1px solid #eceaf2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.cal-empty { background: transparent; border-color: transparent; cursor: default; }
.cal-no-jobs { background: #faf9fc; border-color: #f0edf5; }
.cal-no-jobs .cal-day { color: #cfd3df; }
.cal-no-jobs.cal-sun .cal-day { color: #f2c4cf; }
.cal-no-jobs.cal-sat .cal-day { color: #c4cad8; }

.cal-has-jobs { background: #f3f1fc; border-color: #d9d3f3; }
.cal-sun .cal-day { color: #dc7a90; }
.cal-sat .cal-day { color: #5b6987; }

.cal-selected { background: #8f87c9 !important; border-color: #8f87c9 !important; }
.cal-selected .cal-day, .cal-selected .cal-job-count { color: #fff !important; }

.cal-day { font-size: 13px; font-weight: 800; line-height: 1.1; color: #475266; }
.cal-job-count { font-size: 10.5px; font-weight: 700; color: #6b8fd4; margin-top: 2px; line-height: 1; }

.bottom-nav-footer {
  box-shadow: 0 -4px 18px rgba(143, 135, 201, 0.08);
  border-top: 1px solid #ece8f3;
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.bottom-tabs { min-height: 60px; }
.bottom-tab { color: #8c93a6; padding: 6px 4px; }
.bottom-label { font-size: 11.5px; font-weight: 600; margin-top: 2px; }
.is-active-blue { color: #6f9bc9; }
.is-active-indigo { color: #857cc4; }
.is-active-teal { color: #5d9b89; }

.surface-card {
  background: #ffffff;
  border-radius: 20px;
  border: 1px solid #ece8f2;
  box-shadow: 0 4px 16px rgba(130, 125, 165, 0.05);
}
.kpi-card {
  background: #fff;
  border-radius: 20px;
  padding: 14px 16px;
  border: 1px solid #ece8f2;
  height: 100%;
}
.kpi-blue { border-top: 4px solid #8cb3dc; background: linear-gradient(180deg, #f8fbff 0%, #fff 45%); }
.kpi-teal { border-top: 4px solid #7fb7a5; background: linear-gradient(180deg, #f6fbf9 0%, #fff 45%); }
.kpi-label { font-size: 12px; font-weight: 600; color: #7e8799; }
.kpi-value { font-size: 30px; font-weight: 800; line-height: 1.15; margin-top: 4px; }
.kpi-unit { font-size: 14px; font-weight: 500; color: #8c93a6; }
.kpi-foot { font-size: 12px; color: #a1a8b8; margin-top: 4px; }

.day-list { display: flex; flex-direction: column; gap: 5px; margin-top: 6px; }
.day-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #faf8fd;
  border: 1px solid #f0ecf7;
  border-radius: 12px;
  font-size: 13.5px;
  cursor: pointer;
}
.day-row:hover { background: #f2eefb; }

.daily-overview-card {
  background: linear-gradient(135deg, #fffdfb 0%, #f4f1fc 100%);
  border: 1px solid #e1dbf4;
  border-radius: 20px;
  padding: 14px 16px;
}
.mini-stat {
  background: #fff;
  border-radius: 14px;
  padding: 8px 4px;
  text-align: center;
  border: 1px solid #ece8f3;
}
.mini-val { font-size: 20px; font-weight: 800; line-height: 1.1; }
.mini-lbl { font-size: 11px; color: #848ca0; margin-top: 2px; }

.ratio-bar { display: flex; height: 12px; border-radius: 999px; overflow: hidden; background: #f0edf6; }
.ratio-seg { height: 100%; }
.seg-cash { background: #7ec4a7; }
.seg-transfer { background: #8cb4e2; }
.seg-bill { background: #f0c97a; }
.seg-other { background: #cfd4e2; }
.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 3px; }
.dot-cash { background: #7ec4a7; }
.dot-transfer { background: #8cb4e2; }
.dot-bill { background: #f0c97a; }
.team-chart-list { display: flex; flex-direction: column; gap: 10px; }
.bar-track { height: 10px; background: #f2effa; border-radius: 999px; overflow: hidden; }
.bar-fill { height: 100%; background: linear-gradient(90deg, #9890d1 0%, #b4aee0 100%); border-radius: 999px; }

.matrix-head {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  background: #f8f6fc;
  font-size: 11.5px;
  font-weight: 700;
  color: #6b7285;
  border-bottom: 1px solid #ece8f3;
}
.matrix-block { border-bottom: 1px solid #f0edf6; }
.matrix-block:last-child { border-bottom: none; }
.matrix-row { display: flex; align-items: center; padding: 10px 12px; font-size: 13px; cursor: pointer; }
.matrix-row:hover { background: #fcfbfe; }
.col-team { flex: 1 1 auto; min-width: 0; padding-right: 6px; }
.col-num { width: 34px; text-align: center; flex-shrink: 0; }
.col-act { width: 36px; text-align: right; flex-shrink: 0; }
.matrix-detail {
  background: #faf9fd;
  padding: 8px 14px 12px 26px;
  border-top: 1px dashed #e6e1f2;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.team-job-line { padding-bottom: 6px; border-bottom: 1px dashed #ece8f3; }
.team-job-line:last-child { padding-bottom: 0; border-bottom: none; }

.job-item-card {
  background: #fff;
  border-radius: 18px;
  padding: 13px 15px;
  border: 1px solid #ece8f3;
  border-left: 4px solid #8cb3dc;
}
.job-search { border-left-color: #7fb7a5; }
.job-meta { font-size: 12px; font-weight: 600; color: #8c93a6; }
.job-customer { font-size: 15.5px; font-weight: 700; color: #3f4756; margin-bottom: 6px; }
.job-details { font-size: 13.5px; color: #566073; display: flex; flex-direction: column; gap: 3px; }
.detail-label { color: #8c93a6; margin-right: 4px; }
.phone-link { color: #6b96c4; font-weight: 600; text-decoration: none; }

.pay-badge { font-size: 11.5px; font-weight: 600; padding: 2px 10px; border-radius: 999px; white-space: nowrap; }
.badge-cash { background: #e5f5ee; color: #3b7d63; }
.badge-transfer { background: #e6f0fc; color: #4873a8; }
.badge-bill { background: #fdf3dc; color: #9a7428; }
.badge-other { background: #f2f1f6; color: #697082; }

.state-box {
  background: #fff;
  border-radius: 18px;
  padding: 28px 16px;
  text-align: center;
  border: 1px solid #ece8f3;
  font-size: 13.5px;
}
.q-mb-2xs { margin-bottom: 2px; }
.q-gutter-2xs > * + * { margin-left: 2px; }
.shrink-0 { flex-shrink: 0; }
</style>