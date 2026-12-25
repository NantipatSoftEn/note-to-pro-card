import { expect, it } from 'vitest'
import { addTags, countTags } from './tags'
import { toVideoId } from './youtube'

const ID = 'dQw4w9WgXcQ'

it.each([
  `https://www.youtube.com/watch?v=${ID}`,
  `https://www.youtube.com/watch?list=PL123&v=${ID}&t=42s`,
  `https://m.youtube.com/watch?v=${ID}`,
  `https://youtu.be/${ID}?si=abc`,
  `https://youtube.com/shorts/${ID}`,
  `https://www.youtube.com/live/${ID}?feature=share`,
  `  youtu.be/${ID} `,
])('reads the id of %s', (link) => expect(toVideoId(link)).toBe(ID))

it.each([
  '',
  'hello',
  'https://www.youtube.com/@channel',
  'https://www.youtube.com/playlist?list=PL123',
  'https://www.youtube.com/watch?v=short',
  `https://example.com/watch?v=${ID}`,
  `https://notyoutube.com/watch?v=${ID}`,
  `javascript:alert(1)//youtu.be/${ID}`,
])('refuses %j', (link) => expect(toVideoId(link)).toBeNull())

it('keeps the spelling of tags that are in use', () => {
  expect(addTags(['สอนเล่น'], '#luffy, สอนเล่น, ใหม่ ,', ['Luffy'])).toEqual([
    'สอนเล่น',
    'Luffy',
    'ใหม่',
  ])
})

it('lists the most used tags first', () => {
  expect(countTags([{ tags: ['a', 'b'] }, { tags: ['b'] }])).toEqual(['b', 'a'])
})
