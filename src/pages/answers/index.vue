<script setup lang="ts">
import Taro, { useReady } from '@tarojs/taro'
import { ref } from 'vue'
import './index.scss'
import { usePageShare } from '../../composables/use-page-share'

usePageShare('答案之书 · 想好问题，翻开一页', '/pages/answers/index')

const answers = [
  '可以试试看。',
  '今天先放一放。',
  '从最小的一步开始。',
  '给自己留一个退路。',
  '你的第一反应值得听听。',
  '先问清楚那件你最在意的事。',
  '等一个更合适的时机。',
  '换个角度再看一次。',
  '先做一个能反悔的决定。',
  '留一点余地给意外。',
  '再给自己一晚。',
  '你可以改主意。',
  '把选择交给更了解情况的自己。',
  '先看看手里已经有什么。',
  '选那个你愿意承担后果的。',
  '也许还有第三种办法。',
  '别急着替别人做决定。',
  '现在就迈出那一步。',
  '问问一个你信任的人。',
  '想想明天的你会怎么选。',
  '先去走一小段路。',
  '你心里已经有了一个倾向。',
  '把担心写成一句话。',
  '先问一句，然后再决定。',
  '今天适合做个小试验。',
  '把最麻烦的一步拆开。',
  '先弄清楚自己在等什么。',
  '这件事可以晚一点决定。',
  '看看有没有人愿意搭把手。',
  '给最简单的办法一次机会。',
  '留一晚，醒来再看。',
  '把你舍不得的东西说清楚。',
  '先确认一个事实。',
  '值得为此多跑一趟。',
  '请对方把话说完整。',
  '不妨开个头。',
  '听听那个你一直没问的人。',
  '把范围缩小一点。',
  '先把手头这一件做完。',
  '给这个念头一点时间。',
  '可以先答应一半。',
  '找一找最轻松的起点。',
  '你可以说再想想。',
  '想象一下事情已经办成。',
  '到现场看看再说。',
  '去问一个经历过的人。',
  '这次允许自己慢一点。',
  '先把话说出来。',
  '给自己留一段空白。',
  '重看一眼最早的打算。',
  '想清楚你愿意等多久。',
  '和昨天的想法比一比。',
  '去一个能安静思考的地方。',
  '拿纸笔写下两个选项。',
  '答应自己只试一次。',
  '先给它一个期限。',
  '照顾好今天的精力。',
  '别让别人的着急替你选。',
  '现在适合问个具体的问题。',
  '最重要的事可以先说。',
  '想一想你愿意重复做什么。',
  '从已有的东西里找办法。',
  '可以先做一个小样。',
  '给反对的理由一次机会。',
  '等你能把理由说清楚。',
  '去看一眼你没选的那条路。',
  '让好奇心带你走一小步。',
  '把难开口的话先写下来。',
  '听完再回答。',
  '这件事值得当面聊。',
  '先腾出一点时间。',
  '给自己一次重新开始的机会。',
  '回到最初想解决的问题。',
  '找一个你能接受的折中。',
  '你可以把条件说清楚。',
  '先问问谁会受这件事影响。',
  '去看看最乐观的结果。',
  '把最坏的情况算进去。',
  '先决定什么时候再看。',
  '能退回来的路可以先走走。',
  '这次照你自己的节奏来。',
  '先确认那是不是你想要的。',
  '等一个明确的答复。',
  '试着把问题问得更小。',
  '可以做完这一段再评估。',
  '给相反的答案写一个理由。',
  '不用一次做到底。',
  '从今天做得到的部分开始。',
  '先观察一天。',
  '把决定分成两次做。',
  '你可以请人陪你走一趟。',
  '从你最有把握的部分下手。',
  '先给自己十分钟。',
  '去看一看这件事的细节。',
  '听听自己是期待还是紧张。',
  '把最不能接受的结果圈出来。',
  '选一个你有力气做的。',
  '今天先做准备。',
  '给还没出现的选项留个位子。',
  '等下次见面再问。',
  '可以把那句话说得直一点。',
  '看看省下来的时间能做什么。',
  '先试着用手里的东西解决。',
  '你可以给它多一次机会。',
  '去收集一个新的线索。',
  '先问清楚代价。',
  '从一个小承诺开始。',
  '把决定留给休息过后的自己。',
  '选一个能让你睡踏实的。',
  '今天可以先停在这里。',
  '看看谁能和你分担一点。',
  '把时间留给你真正在意的事。',
  '再读一次那条消息。',
  '先做那个能减少犹豫的动作。',
  '看看这件事有没有截止日期。',
  '让自己听见那个答案。',
  '去看看这扇门开着没有。',
  '有些事走近了才看得清。',
  '值得认真试一次。',
  '回头看看你已经走了多远。',
] as const

const page = ref<number | null>(null)
let edge: { top: number; height: number } | undefined

useReady(() => {
  Taro.createSelectorQuery()
    .select('#answer-edge')
    .boundingClientRect((rect) => {
      if (rect && !Array.isArray(rect) && rect.height > 0) edge = rect
    })
    .exec()
})

function openBook(event: { changedTouches: ArrayLike<{ clientY: number }> }) {
  const finger = event.changedTouches[0]
  if (!finger || !edge) return
  const index = Math.floor(((finger.clientY - edge.top) / edge.height) * answers.length)
  page.value = Math.max(0, Math.min(answers.length - 1, index))
}
</script>

<template>
  <view class="answer-room">
    <view v-show="page === null" class="closed-book">
      <view
        id="answer-edge"
        class="book-fore-edge"
        aria-label="点书页翻开答案之书"
        @touchend="openBook"
      >
        <view v-for="(_, index) in answers" :key="index" class="book-edge-line" />
      </view>
    </view>

    <view v-if="page !== null" class="open-book">
      <view class="book-page book-page-left">
        <text class="book-title">答案之书</text>
        <button class="book-close" @tap="page = null">合上书</button>
      </view>
      <view class="book-page book-page-right">
        <text class="book-answer">{{ answers[page] }}</text>
        <text class="book-page-number">{{ page + 1 }}</text>
      </view>
    </view>
  </view>
</template>
