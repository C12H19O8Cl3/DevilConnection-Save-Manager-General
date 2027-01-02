<script>
import App from './App.js';
import { stat } from './js/context.js';

export default App;
</script>

<template>
  <!-- 右上角通知 -->
  <div id="message-container" ref="messageContainer">
    <TransitionGroup name="message" @before-leave="beforeMessageLeave">
      <div v-for="message in messages" :key="message.id" class="message-body" :data-message-id="message.id"
        :class="`message-${message.type}`">
        <!--svg class="message-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path v-if="message.type === 'success'" d="m5 12 4 4L19 6" />
          <path v-else-if="message.type === 'fail'" d="m7 7 10 10M17 7 7 17" />
          <template v-else>
            <path d="M12 11v6" />
            <path d="M12 7h.01" />
          </template>
        </svg-->
        <span class="message-text" :role="message.type === 'fail' ? 'alert' : 'status'">{{ message.text }}</span>
        <button class="message-close" type="button" aria-label="关闭消息" title="关闭"
          @click="dismissMessage(message.id)">&times;</button>
        <span v-if="message.duration > 0" class="message-progress"
          :style="{ animationDuration: `${message.duration}ms` }" aria-hidden="true"></span>
      </div>
    </TransitionGroup>
  </div>

  <!-- 顶栏 -->
  <div id="top-panel" v-if="stat.currentPage !== null">
    <button id="button-home" class="top-button" @click="stat.currentPage = 'home';">主页</button>
    <button id="button-sf" class="top-button" @click="stat.currentPage = 'sf';">全局系统变量</button>
    <button id="button-tyrano-save" class="top-button" @click="stat.currentPage = 'tyrano-save';">存档管理</button>
    <!--button id="button-f" class="top-button" @click="stat.currentPage = 'f';">单个存档编辑</button-->
    <!--button id="button-runtime" class="top-button" @click="stat.currentPage = 'runtime';">运行时调试</button-->
    <button id="button-editor-documents" class="top-button" @click="stat.currentPage = 'editor-documents';">文档</button>
    <button 
      id="button-export" 
      class="top-button" 
      @click="exportSave();"
      v-if="!stat.fsAvailable"
    >导出</button>
    <button 
      id="button-export" 
      class="top-button" 
      @click="reloadSave();"
      v-else
    >重新读取存档</button>
  </div>
  <div id="top-panel" v-else-if="stat.fsAvailable">
    <button class="top-button" @click="fallback2ZIP">回到上传ZIP模式</button>
  </div>

  <!-- 全局错误弹窗 -->
  <dialog id="error-dialog" ref="errorDialog" @cancel.prevent="errorDialog.open = false"
    @close="errorDialog.open = false">
    <div class="modal">
      <div class="toast-content" aria-live="assertive">
        <h2>喜报：屎山炸了</h2>
        <p v-for="detail in errorDialog.details" :key="detail.label">
          <strong>{{ detail.label }}</strong>
          <code>{{ detail.value }}</code>
        </p>
      </div>
      <div class="toast-actions">
        <button class="toast-button" type="button" @click="errorDialog.open = false">确定</button>
      </div>
    </div>
  </dialog>

  <!-- 开屏欢迎弹窗 -->
  <dialog id="welcome-dialog" ref="welcomeDialog" @cancel.prevent="dismissWelcome" @close="welcomeDialog.open = false">
    <div class="modal">
      <div class="toast-content">
        <h2>欢迎使用 DevilConnection Save Manager！</h2>
        <p>这里是《恶魔连结》的存档查看与编辑工具，希望能帮你更好地了解游戏里的各种机制。</p>
        <p>如果你是第一次使用，建议先看看教程，了解如何备份存档、选择正确的操作模式后再动手修改。后续需要重新查看教程，可以进入「文档」页面。</p>
        <p>已经熟悉用法了？那就直接开始吧。</p>
      </div>
      <div class="toast-actions welcome-actions">
        <label class="welcome-dont-show">
          <input type="checkbox" v-model="welcomeDialog.dontShowAgain">
          <span>不再显示</span>
        </label>
        <button class="toast-button" type="button" @click="openTutorialFromWelcome">查看教程</button>
        <button class="toast-button" type="button" @click="dismissWelcome">关闭</button>
      </div>
    </div>
  </dialog>

  <!-- 通用HTML弹窗 -->
  <dialog id="html-dialog" ref="htmlDialog" @cancel.prevent="htmlDialog.open = false" @close="htmlDialog.open = false">
    <div class="modal">
      <div class="toast-content">
        <h2 v-if="htmlDialog.title">{{ htmlDialog.title }}</h2>
        <div v-html="htmlDialog.content"></div>
      </div>
      <div class="toast-actions">
        <button class="toast-button" type="button" @click="htmlDialog.open = false">关闭</button>
      </div>
    </div>
  </dialog>

  <!-- 保存冲突确认弹窗 -->
  <dialog id="save-conflict-dialog" ref="saveConflictDialog" @cancel.prevent="cancelSaveConflict"
    @close="saveConflict.open = false">
    <div class="modal">
      <div class="toast-content" aria-live="polite">
        <h2>存档已被修改</h2>
        <p>
          磁盘上的 <code>{{ saveConflict.fileName }}</code> 与页面内存中的数据不一致。是不是启动游戏后才修改的？如果游戏仍在运行，请先<strong>完全关闭游戏</strong>，再点击“确定”保存。
        </p>
        <p>
          确定后将自动写回磁盘：以磁盘上的最新存档为基础，只写入本次修改的变量
          <code>{{ saveConflict.variableName }}</code>，不会覆盖游戏产生的新进度。
        </p>
        <p v-if="saveConflict.busy">正在保存…</p>
        <p v-if="saveConflict.error" style="color:#c00" role="alert">{{ saveConflict.error }}</p>
      </div>
      <div class="toast-actions">
        <button class="toast-button" type="button" :disabled="saveConflict.busy" @click="confirmSaveConflict">确定</button>
        <button class="toast-button" type="button" :disabled="saveConflict.busy" @click="cancelSaveConflict">取消</button>
      </div>
    </div>
  </dialog>

  <!-- ZIP导出弹窗 -->
  <dialog id="zip-export-dialog" ref="zipExportDialog" @cancel.prevent="zipExport.open = false"
    @close="zipExport.open = false">
    <div class="modal">
      <div class="toast-content" aria-live="polite">
        <h2>导出ZIP</h2>
        <p v-if="zipExport.stage === 'confirm'">
          将当前页面中的存档数据打包为 ZIP 下载。请先保留原始存档备份，是否继续？
        </p>
        <p v-else-if="zipExport.stage === 'progress'">
          正在处理 {{ zipExport.currentIndex }}/{{ zipExport.total }}：<code>{{ zipExport.currentFile }}</code>
        </p>
        <p v-else-if="zipExport.stage === 'compressing'">正在生成 ZIP…</p>
        <p v-else>ZIP 已生成并开始下载。</p>
      </div>
      <div class="toast-actions">
        <template v-if="zipExport.stage === 'confirm'">
          <button class="toast-button" type="button" @click="generateZIP">确定</button>
          <button class="toast-button" type="button" @click="zipExport.open = false">取消</button>
        </template>
        <button v-else-if="zipExport.stage === 'complete'" class="toast-button" type="button"
          @click="zipExport.open = false">关闭</button>
      </div>
    </div>
  </dialog>

  <!-- SF变量编辑弹窗 -->
  <dialog id="toast-sf-edit" ref="sfEditorDialog" @cancel.prevent="closeSFEditPanel" @close="sfEditor.open = false">
    <div class="modal">
      <div class="toast-content">
        <div v-if="sfEditor.open" class="var-panel monospc" :class="`var-panel-${sfEditor.riskLevel}`">
          <div class="var-panel-head">
            <div class="var-title var-name">{{ sfEditor.name }}</div>
            <div class="var-type">{{ sfEditor.type }}</div>
          </div>
          <div class="var-title var-value">
            <label v-if="sfEditor.type === 'boolean' || sfEditor.type === 'number-switch'" class="switch-control">
              <input ref="sfEditorInput" class="switch-input" type="checkbox" role="switch"
                :checked="sfEditor.type === 'boolean' ? sfEditor.value : Number(sfEditor.value) !== 0"
                :aria-label="sfEditor.name"
                @change="sfEditor.value = sfEditor.type === 'boolean' ? $event.target.checked : ($event.target.checked ? '1' : '0')">
              <span class="switch-track" aria-hidden="true">
                <span class="switch-thumb"></span>
              </span>
              <span class="switch-state">
                {{ (sfEditor.type === 'boolean' ? sfEditor.value : Number(sfEditor.value) !== 0) ? '开启' : '关闭' }}
              </span>
            </label>
            <input v-else-if="sfEditor.type === 'number'" ref="sfEditorInput" v-model="sfEditor.value"
              class="var-edit-input input-var" type="number">
            <input v-else-if="sfEditor.type === 'string'" ref="sfEditorInput" v-model="sfEditor.value"
              class="var-edit-input input-var" type="text">
            <textarea v-else ref="sfEditorInput" v-model="sfEditor.value" class="var-edit-input input-var"
              rows="6"></textarea>
          </div>
          <div class="var-description" v-html="sfEditor.detailedDescription"></div>
          <div class="var-description" style="color:#c00" role="alert">
            {{ sfEditor.error }}
          </div>
        </div>
      </div>
      <form class="toast-actions" method="dialog">
        <template v-if="sfEditor.open">
          <button class="toast-button" type="button" :disabled="sfEditor.saving"
            @click="saveSFVariableEdit">{{ sfEditor.saving ? '保存中…' : '确定' }}</button>
          <button class="toast-button" type="button" :disabled="sfEditor.saving"
            @click="closeSFEditPanel">取消</button>
        </template>
      </form>
    </div>
  </dialog>

  <!-- F变量编辑弹窗 -->
  <dialog id="toast-f-edit" ref="fEditorDialog" @cancel.prevent="closeFEditPanel" @close="fEditor.open = false">
    <div class="modal">
      <div class="toast-content">
        <div v-if="fEditor.open" class="var-panel monospc" :class="`var-panel-${fEditor.riskLevel}`">
          <div class="var-panel-head">
            <div class="var-title var-name">{{ fEditor.name }}</div>
            <div class="var-type">{{ fEditor.type }}</div>
          </div>
          <div class="var-title var-value">
            <label v-if="fEditor.type === 'boolean' || fEditor.type === 'number-switch'" class="switch-control">
              <input ref="fEditorInput" class="switch-input" type="checkbox" role="switch"
                :checked="fEditor.type === 'boolean' ? fEditor.value : Number(fEditor.value) !== 0"
                :aria-label="fEditor.name"
                @change="fEditor.value = fEditor.type === 'boolean' ? $event.target.checked : ($event.target.checked ? '1' : '0')">
              <span class="switch-track" aria-hidden="true">
                <span class="switch-thumb"></span>
              </span>
              <span class="switch-state">
                {{ (fEditor.type === 'boolean' ? fEditor.value : Number(fEditor.value) !== 0) ? '开启' : '关闭' }}
              </span>
            </label>
            <input v-else-if="fEditor.type === 'number'" ref="fEditorInput" v-model="fEditor.value"
              class="var-edit-input input-var" type="number">
            <input v-else-if="fEditor.type === 'string'" ref="fEditorInput" v-model="fEditor.value"
              class="var-edit-input input-var" type="text">
            <textarea v-else ref="fEditorInput" v-model="fEditor.value" class="var-edit-input input-var"
              rows="6"></textarea>
          </div>
          <div class="var-description" v-html="fEditor.detailedDescription"></div>
          <div class="var-description" style="color:#c00" role="alert">
            {{ fEditor.error }}
          </div>
        </div>
      </div>
      <form class="toast-actions" method="dialog">
        <template v-if="fEditor.open">
          <button class="toast-button" type="button" :disabled="fEditor.saving"
            @click="saveFVariableEdit">{{ fEditor.saving ? '保存中…' : '确定' }}</button>
          <button class="toast-button" type="button" :disabled="fEditor.saving"
            @click="closeFEditPanel">取消</button>
        </template>
      </form>
    </div>
  </dialog>

  <!-- 照片预览弹窗 -->
  <dialog id="photo-preview" ref="photoPreviewDialog" @cancel.prevent="photoPreview.open = false"
    @close="photoPreview.open = false" @click.self="photoPreview.open = false">
    <div class="photo-preview-modal">
      <img class="photo-preview-img" :src="photoPreview.src" :alt="photoPreview.date">
      <div class="photo-preview-bar">
        <span class="photo-preview-date monospc">{{ photoPreview.date }}</span>
        <div class="toast-actions">
          <button class="toast-button" type="button" @click="downloadPhotoPreview">下载原图</button>
          <button class="toast-button" type="button" @click="photoPreview.open = false">关闭</button>
        </div>
      </div>
    </div>
  </dialog>

  <!-- 收集项详情 -->
  <dialog id="collection-details-dialog" ref="collectionDetailsDialog" @cancel.prevent="collectionDetails.open = false"
    @close="collectionDetails.open = false">
    <div class="modal">
      <div class="toast-content">
        <h2>{{ collectionDetails.title }}</h2>
        <ul class="collection-detail-list">
          <li v-for="(item, index) in collectionDetails.items" :key="collectionDetails.key + '-' + index"
            class="collection-detail-item">
            <div class="collection-item-left">
              <span>{{ item.displayName || item.title || item.name || item.id || '未知项目' }}</span>
              <small v-if="item.unlock">{{ item.unlock }}</small>
            </div>
            <svg class="collection-check" v-if="isCollectionItemCollected(item)">
              <use href="#icon-circle-check"></use>
            </svg>
          </li>
        </ul>
      </div>
      <div class="toast-actions">
        <button class="toast-button" type="button" @click="collectionDetails.open = false">关闭</button>
      </div>
    </div>
  </dialog>

  <div class="main-container">
    <Transition :name="pageTransitionName" mode="out-in">

      <!-- 加载页 -->
      <label id="load-page" class="file-dropzone" for="upload-file"
        v-if="stat.currentPage === null && !stat.fsAvailable" key="load">
        <input id="upload-file" class="file-dropzone-input" type="file" aria-describedby="upload-file-hint"
          @change="onFileChange">
        <span class="file-dropzone-title">拖拽ZIP文件到此处</span>
        <span id="upload-file-hint" class="file-dropzone-hint">或点击选择文件</span>
        <span id="upload-file-hint2" class="file-dropzone-hint">将<code>游戏目录/_storage文件夹</code>下的所有sav打包为zip文件上传</span>
      </label>
      <button id="load-folder-page" class="file-dropzone" v-else-if="stat.currentPage === null && stat.fsAvailable"
        @click="loadFolder">
        <span class="file-dropzone-title">选择游戏文件夹</span>
        <span id="upload-file-hint" class="file-dropzone-hint">即在Steam中选择【浏览本地文件】所见文件夹</span>
      </button>

      <!-- 主页面 -->
      <div id="home-container" class="main-content" v-else-if="stat.currentPage === 'home'" key="home">
        <!--nav class="home-section-nav" aria-label="主页分区">
          <a href="#home-info">信息</a>
          <a href="#home-progress">通关</a>
          <a href="#home-collection">收藏</a>
        </nav-->

        <section id="home-info" class="home-section">
          <header class="home-section-heading">
            <div><!--span class="home-section-index">01 / PLAYER</span--><h2>信息</h2></div>
          </header>
          <div class="home-info-grid">
            <article class="home-panel home-profile-card">
              <!--span class="home-card-kicker">SUMMONER PROFILE</span-->
              <h3 id="home-hello-name">{{ playerName }}</h3>
              <div class="home-profile-details">
                <div v-if="activeSubtitle">
                  <span>当前周目</span>
                  <strong v-html="activeSubtitle"></strong>
                </div>
                <div><span>性别</span><strong>{{ playerGender }}</strong></div>
                <div><span>最近存档</span><strong>{{ activeSaveDate || '暂无存档记录' }}</strong></div>
              </div>
            </article>
            <article class="home-panel home-neo-card">
              <p id="home-neo-comment">{{ neoComment || '……' }}</p>
            </article>
          </div>
        </section>

        <section id="home-progress" class="home-section">
          <header class="home-section-heading">
            <div><!--span class="home-section-index">02 / THIS RUN</span--><h2>通关</h2></div>
          </header>
          <div class="home-run-grid">
            <article v-for="progress in [runEndingProgress, runCharacterProgress]" :key="progress.key"
              class="home-panel home-run-card">
              <div class="home-run-card-heading">
                <div><!--span class="home-card-kicker">{{ progress.kicker }}</span--><h3>{{ progress.title }}</h3></div>
                <strong class="home-run-count monospc">{{ progress.current }}<small> / {{ progress.max }}</small></strong>
              </div>
              <div class="home-progress-track" role="progressbar" :aria-label="progress.title"
                :aria-valuenow="progress.current" :aria-valuemin="0" :aria-valuemax="progress.max">
                <span :style="{ width: `${progress.percent}%` }"></span>
              </div>
              <p class="home-run-summary">
                {{ progress.pending.length ? `还有 ${progress.pending.length} 项未完成` : '本轮已全部收集' }}
              </p>
              <details v-if="progress.pending.length" class="home-progress-details">
                <summary>查看待完成项目与路线提示</summary>
                <ul class="home-unlock-list">
                  <li v-for="item in progress.pending" :key="item.name || item.id">
                    <span class="home-unlock-title">
                      <span class="home-unlock-id monospc">{{ item.id ? `END ${item.id}` : '角色' }}</span>
                      {{ item.displayName || item.title || item.name }}
                    </span>
                    <small>{{ item.unlock || '暂无解锁说明' }}</small>
                  </li>
                </ul>
              </details>
              <details v-if="progress.completed.length" class="home-completed-details">
                <summary>已完成 {{ progress.completed.length }} 项</summary>
                <ul class="home-completed-list">
                  <li v-for="item in progress.completed" :key="item.name || item.id">
                    {{ item.displayName || item.title || item.name }}
                  </li>
                </ul>
              </details>
              <p v-if="!sf" class="home-data-hint">未找到全局系统变量存档。</p>
            </article>
          </div>
        </section>

        <section id="home-collection" class="home-section">
          <header class="home-section-heading">
            <div><!--span class="home-section-index">03 / COLLECTION</span--><h2>收藏</h2></div>
            <!--span class="home-section-note">已解锁内容会自动标记</span-->
          </header>

          <div class="home-collection-overview">
            <article class="home-panel">
              <h3>进度总览</h3>
              <div class="home-ring-card">
              <div id="home-progress-ring" class="ring-wrap">
                <template v-for="seg in collectionProgress" :key="seg.key">
                  <div class="ring-slot" :style="{ '--ring-index': seg.index, '--ring-color': seg.color }"></div>
                  <div class="ring-seg"
                    :style="{ '--ring-index': seg.index, '--progress': seg.percent, '--ring-color': seg.color }"></div>
                </template>
                <div class="ring-center" id="home-progress-text">{{ collectionTotalText }}</div>
              </div>
              <ul class="ring-legend">
                <li v-for="item in collectionList" :key="item.key" class="ring-legend-item">
                  <span class="ring-legend-swatch" :style="{ background: item.color }"></span>
                  <button class="home-collection-label" type="button" @click="openCollectionItem(item)">
                    {{ item.label }}
                  </button>
                  <span class="ring-legend-value monospc">{{ item.current }}/{{ item.max }}</span>
                </li>
              </ul>
              </div>
            </article>

            <article class="home-panel home-omake-card">
              <div class="home-omake-content">
                <!--span class="home-card-kicker">OMAKE THEATER</span-->
                <h3>库皮哒呀小剧场</h3>
                <!--div class="home-omake-progress">
                  <span class="monospc">{{ omakeCollectedCount }} / {{ omakeItems.length }}</span>
                  <div class="home-progress-track" role="progressbar" aria-label="小剧场收集进度"
                    :aria-valuenow="omakeCollectedCount" aria-valuemin="0"
                    :aria-valuemax="omakeItems.length">
                    <span :style="{ width: `${omakeProgressPercent}%` }"></span>
                  </div>
                </div-->
                <ol class="home-omake-grid" aria-label="小剧场编号">
                  <li v-for="item in omakeItems" :key="item.id" class="home-omake-cell"
                    :class="{ 'is-read': item.collected }"
                    :aria-label="`OMAKE ${item.id}${item.collected ? '，已阅读' : ''}`">
                    <span>{{ item.id }}</span>
                  </li>
                </ol>
              </div>
            </article>
          </div>

          <article class="home-panel home-global-endings-panel">
            <div class="home-global-endings-heading">
              <h3>收藏室结局</h3>
              <span v-if="sf" class="monospc">{{ globalEndingCollectedCount }} / {{ globalEndingItems.length }}</span>
            </div>
            <p v-if="!sf" class="home-data-hint">未找到全局系统变量存档。</p>
            <ul v-else class="home-global-ending-list" aria-label="收藏室结局收藏状态">
              <li v-for="item in globalEndingItems" :key="item.id"
                :class="{ 'is-collected': item.collected }"
                :aria-label="`END ${item.id} ${item.title}${item.collected ? '，已收藏' : '，未收藏'}`"
                :title="item.unlock || item.title">
                <span class="home-global-ending-id monospc">END {{ item.id }}</span>
                <span class="home-global-ending-title">{{ item.title }}</span>
                <span class="home-global-ending-mark" aria-hidden="true">{{ item.collected ? '✓' : '' }}</span>
              </li>
            </ul>
          </article>

          <article class="home-panel home-ngscene-panel">
            <div class="home-ngscene-heading">
              <div><!--span class="home-card-kicker">SIDE STORIES</span--><h3>番外</h3></div>
              <span class="monospc">{{ ngSceneCollectedCount }} / {{ ngSceneItems.length }}</span>
            </div>
            <div class="home-scene-rail">
              <article v-for="item in ngSceneItems" :key="item.name" class="home-scene-card"
                :class="{ 'is-collected': item.collected }">
                <div class="home-scene-image">
                  <img v-if="item.preview" :src="item.preview" :alt="item.title" loading="lazy">
                  <span v-else class="home-scene-placeholder">SIDE STORY</span>
                  <!--span class="home-scene-state">{{ item.collected ? '已观看' : '未解锁' }}</span-->
                </div>
                <div class="home-scene-copy">
                  <h4>{{ item.title }}</h4>
                  <p>{{ item.unlock || '暂无解锁说明' }}</p>
                </div>
              </article>
            </div>
          </article>
          
          <!--details class="home-photo-details">
            <summary>照片记录</summary-->
        </section>
        <section>   
          <header class="home-section-heading">
            <div><h2>图册</h2></div>
          </header> 
            <div id="photo-container">
              <div v-if="!photos" class="var-description">未找到照片存档，请确认 ZIP 中包含 DevilConnection_photo_ids.sav。</div>
              <template v-else>
                <div id="photo-book">
                  <div id="photo-prev" v-if="stat.currentPhotoPage > 1" @click="stat.currentPhotoPage--">
                    <svg class="switch-page-icon">
                      <use href="#icon-chevron-left"></use>
                    </svg>
                  </div>
                  <div id="photo-book-page" class="main-content">
                    <div v-for="(photo, index) in photoSlots" :key="stat.currentPhotoPage + '-' + index"
                      class="sav-panel photo-panel" :class="{ 'photo-panel-empty': !photo }"
                      @click="photo && openPhotoPreview(photo)">
                      <img class="sav-img" :src="photo ? (photo.thumb || emptyImg) : emptyImg">
                      <div class="sav-main">
                        <div class="sav-date" v-if="photo">{{ photo.date }}</div>
                        <div class="sav-day" v-else>NO PHOTO</div>
                      </div>
                    </div>
                  </div>
                  <div id="photo-next" v-if="stat.currentPhotoPage < maxPhotoPages" @click="stat.currentPhotoPage++">
                    <svg class="switch-page-icon">
                      <use href="#icon-chevron-right"></use>
                    </svg>
                  </div>
                </div>
                <div id="photo-page-switcher">
                  <span class="monospc input-f">{{ stat.currentPhotoPage }}</span> / <span class="monospc input-f">{{
                    maxPhotoPages }}</span>
                </div>
              </template>
            </div>
          <!--/details-->
        </section>
      </div>

      <!-- SF变量页面 -->
      <div class="main-content" v-else-if="stat.currentPage === 'sf'" key="sf">
        <div id="var-search-bar">
          <input 
            id="var-search-input" 
            class="input-var" 
            v-model="stat.searchContent" 
            placeholder="搜索……"
          >
          <!--div>{{ JSON.stringify(searchKeys) }}</div-->
        </div>
        <details v-for="category in filteredSFCategories" :key="`sf-category.${category}`" open>
          <summary>{{ info.categoryCN[category] }}</summary>
          <div class="var-grid main-content">
            <div v-if="!sf" class="var-description">未找到全局系统变量存档，请确认 ZIP 中包含 DevilConnection_sf.sav。</div>
            <template v-else>
              <div 
                v-for="key in getSortedSFKeys(category)" 
                :key="`sf.${key}`" class="var-panel monospc"
                :class="`var-panel-${info.sfInfo[key].riskLevel}`" 
                role="button" 
                tabindex="0"
                @click="openSFEditPanel(key)" 
                @keydown.enter="openSFEditPanel(key)"
                @keydown.space.prevent="openSFEditPanel(key)"
              >
                <div class="var-panel-head">
                  <div class="var-title var-name">{{ key }}</div>
                  <div class="var-type">{{ info.typeCN[info.sfInfo[key].type] ?? '未知类型' }}</div>
                </div>
                <div class="var-title var-value" v-html="getValueDisplay(sf[key], info.sfInfo[key].type)"></div>
                <div class="var-description" v-html="info.sfInfo[key].description"></div>
              </div>
            </template>
          </div>
        </details>
      </div>

      <!-- TYRANO存档管理页面 -->
      <div id="tyrano-sav-container" class="main-content" v-else-if="stat.currentPage === 'tyrano-save'"
        key="tyrano-save">
        <div id="sav-book">
          <div id="sav-prev" @click="currentFPage--">
            <svg class="switch-page-icon">
              <use href="#icon-chevron-left"></use>
            </svg>
          </div>
          <div id="sav-book-page" class="main-content">
            <div class="sav-panel" v-for="no in 6"
              @click="stat.currentFNo = (currentFPage - 1) * 6 + no; stat.currentPage = 'f'">
              <img class="sav-img" :src="getFDisplayWithNo(no).img" />
              <div class="sav-main">
                <div class="sav-day">{{ getFDisplayWithNo(no).saveHead }}</div>
                <div class="sav-progress"
                  v-if="getFDisplayWithNo(no).hasSave && getFDisplayWithNo(no).process !== null">
                  <svg class="progress-icon" width="16" height="16">
                    <use href="#icon-circle-check" v-if="getFDisplayWithNo(no).process > 0"></use>
                    <use href="#icon-circle" v-else></use>
                  </svg>
                  <svg class="progress-icon" width="16" height="16">
                    <use href="#icon-circle-check" v-if="getFDisplayWithNo(no).process > 1"></use>
                    <use href="#icon-circle" v-else></use>
                  </svg>
                  <svg class="progress-icon" width="16" height="16">
                    <use href="#icon-circle-check" v-if="getFDisplayWithNo(no).process > 2"></use>
                    <use href="#icon-circle" v-else></use>
                  </svg>
                </div>
                <div class="sav-subtitle" v-if="getFDisplayWithNo(no).hasSave" v-html="getFDisplayWithNo(no).subtitle">
                </div>
                <div class="sav-date" v-if="getFDisplayWithNo(no).hasSave">{{ getFDisplayWithNo(no).date }}</div>
              </div>
            </div>
          </div>
          <div id="sav-next" @click="currentFPage++">
            <svg class="switch-page-icon">
              <use href="#icon-chevron-right"></use>
            </svg>
          </div>
        </div><br>
        <div id="page-switcher">
          <input class="monospc input-f" type="number" v-model="currentFPage"> / <span
            class="monospc input-f">{{ maxFPages }}</span>
        </div>
      </div>
      <!---->

      <!-- F变量页面 -->
      <div id="grid-f" class="main-content" v-else-if="stat.currentPage === 'f'" key="f">
        <div v-if="!editingF" class="var-description">未找到当前存档的 F 变量，请先选择一个有效存档。</div>
        <template v-else>
          <input 
            id="var-search-input" 
            class="input-var" 
            v-model="stat.searchContent" 
            placeholder="搜索……"
          >
          <details v-for="category in filteredFCategories" :key="`f-category.${category}`" open>
            <summary>{{ info.categoryCN[category] ?? category }}</summary>
            <div class="var-grid main-content">
              <div v-for="key in getSortedFKeys(category)" :key="`f.${key}`" class="var-panel monospc"
                :class="`var-panel-${info.fInfo[key].riskLevel}`" role="button" tabindex="0"
                @click="openFEditPanel(key)" @keydown.enter="openFEditPanel(key)"
                @keydown.space.prevent="openFEditPanel(key)">
                <div class="var-panel-head">
                  <div class="var-title var-name">{{ key }}</div>
                  <div class="var-type">{{ info.typeCN[info.fInfo[key].type] ?? '未知类型' }}</div>
                </div>
                <div class="var-title var-value" v-html="getValueDisplay(editingF[key], info.fInfo[key].type)"></div>
                <div class="var-description" v-html="info.fInfo[key].description"></div>
              </div>
            </div>
          </details>
        </template>
      </div>

      <!-- 文档 -->
      <div id="editor-documents" class="main-content" v-else-if="stat.currentPage === 'editor-documents'"
        key="editor-documents">
        <nav class="documents-sidebar" aria-label="文档列表">
          <h2 class="documents-sidebar-title">文档</h2>
          <button v-for="item in documents.items" :key="item.path" class="documents-list-item"
            :class="{ 'is-active': documents.selectedPath === item.path }"
            :aria-current="documents.selectedPath === item.path ? 'page' : null" type="button"
            @click="openDocument(item)">{{ item.name }}</button>
          <div v-if="!documents.items.length" class="documents-empty">
            {{ documents.listLoading ? '正在加载…' : '暂无文档' }}
          </div>
        </nav>
        <main class="documents-reader" aria-live="polite">
          <div v-if="documents.listError" class="documents-status documents-error" role="alert">
            {{ documents.listError }}
          </div>
          <div v-else-if="documents.error" class="documents-status documents-error" role="alert">
            {{ documents.error }}
          </div>
          <div v-else-if="documents.loading || documents.listLoading" class="documents-status">正在加载文档…</div>
          <div v-else-if="documents.selectedPath" class="documents-markdown" v-html="documents.renderedContent"></div>
          <div v-else class="documents-status">请从左侧选择文档。</div>
        </main>
      </div>
    </Transition>
  </div>
</template>
