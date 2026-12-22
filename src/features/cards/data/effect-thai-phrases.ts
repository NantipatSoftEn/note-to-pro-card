/**
 * Wording that is too rare for a rule in effect-thai.ts. A key is one clause,
 * condition or event, without its duration and with a small first letter.
 */
export const PHRASES: Record<string, string> = {
  // Clauses
  '1 DON!! card placed during your DON!! Phase is given to your Leader':
    'DON!! 1 ใบที่วางในดอนเฟสของเราจะติดให้ลีดเดอร์ของเรา',
  "activate this card's Main effect": 'ใช้เอฟเฟกต์ "ใช้ในเมนเฟส" ของการ์ดนี้',
  'add up to 1 additional DON!! card and rest it':
    'เพิ่ม DON!! อีกไม่เกิน 1 ใบ แบบนอน',
  'add up to 4 additional DON!! cards and rest them':
    'เพิ่ม DON!! อีกไม่เกิน 4 ใบ แบบนอน',
  'add 1 DON!! card from your DON!! deck and set it as active':
    'เพิ่ม DON!! จากเด็ค DON!! 1 ใบ แบบตั้ง',
  'add 2 DON!! cards from your DON!! deck and rest them':
    'เพิ่ม DON!! จากเด็ค DON!! 2 ใบ แบบนอน',
  'your opponent may add 1 DON!! card from their DON!! deck and set it as active':
    'คู่แข่งเลือกเพิ่ม DON!! จากเด็ค DON!! ของตัวเอง 1 ใบ แบบตั้งได้',
  'add 1 card from the top of your deck to the top of your Life cards':
    'เพิ่มการ์ดบนเด็คไปไว้บนสุดของไลฟ์ 1 ใบ',
  'add up to 1 card from the top of your deck to the top of your Life cards instead of drawing 1 card':
    'เพิ่มการ์ดบนเด็คไปไว้บนสุดของไลฟ์ไม่เกิน 1 ใบ แทนการจั่ว 1 ใบ',
  'add 1 card from your Life area to your hand': 'เอาไลฟ์ของเรา 1 ใบขึ้นมือ',
  "add up to 1 card from the top of your opponent's Life cards to the owner's hand":
    'ส่งไลฟ์ใบบนสุดของคู่แข่งขึ้นมือเจ้าของ สูงสุด 1 ใบ',
  'your opponent adds 1 card from the top of their Life cards to their hand':
    'คู่แข่งเอาไลฟ์ใบบนสุดของตัวเอง 1 ใบขึ้นมือ',
  'your opponent adds 1 card from their Life area to their hand':
    'คู่แข่งเอาไลฟ์ของตัวเอง 1 ใบขึ้นมือ',
  'apply each of the following effects based on the number of cards in your trash':
    'ได้ผลแต่ละข้อต่อไปนี้ตามจำนวนการ์ดในแทรชเรา',
  "apply each of the following effects based on this Character's power":
    'ได้ผลแต่ละข้อต่อไปนี้ตามพลังของตัวละครนี้',
  "at the end of a battle in which this Character battles your opponent's Character with a cost of 5 or less, place the opponent's Character you battled with at the bottom of the owner's deck":
    'จบแบทเทิลที่ตัวละครนี้แบทเทิลกับตัวละครคู่แข่งคอสต์ 5 หรือต่ำกว่า ส่งตัวละครคู่แข่งใบนั้นไปใต้เด็คเจ้าของ',
  "at the end of a battle in which this Character battles your opponent's Character, you may K.O. the opponent's Character you battled with":
    'จบแบทเทิลที่ตัวละครนี้แบทเทิลกับตัวละครคู่แข่ง เลือก K.O. ตัวละครคู่แข่งใบนั้นได้',
  'change the attack target to the selected Character':
    'เปลี่ยนเป้าหมายการโจมตีเป็นตัวละครที่เลือก',
  'change the attack target to the selected card':
    'เปลี่ยนเป้าหมายการโจมตีเป็นการ์ดที่เลือก',
  'change the target of that attack to this Leader or to one of your {Blackbeard Pirates} type Character cards':
    'เปลี่ยนเป้าหมายการโจมตีเป็นลีดเดอร์นี้ หรือตัวละครประเภท Blackbeard Pirates ของเรา 1 ใบ',
  'change the target of the attack to your [Eustass"Captain"Kid] with 5000 base power or more':
    'เปลี่ยนเป้าหมายการโจมตีเป็น Eustass"Captain"Kid ของเรา (พลังตั้งต้น 5000 หรือสูงกว่า)',
  "choose 1 card from your opponent's hand": 'เลือกการ์ดบนมือคู่แข่ง 1 ใบ',
  "choose 2 cards from your opponent's hand": 'เลือกการ์ดบนมือคู่แข่ง 2 ใบ',
  "choose a cost and reveal 1 card from the top of your opponent's deck":
    'ทายเลขคอสต์ แล้วเปิดการ์ดบนสุดของเด็คคู่แข่ง 1 ใบ',
  "choose up to 1 of your opponent's Characters with a cost of 6 or less instead of a Character with a cost of 4 or less":
    'เลือกตัวละครคู่แข่งคอสต์ 6 หรือต่ำกว่า สูงสุด 1 ใบ แทนตัวละครคอสต์ 4 หรือต่ำกว่า',
  'draw 1 card when your opponent activates an Event':
    'จั่ว 1 ใบเมื่อคู่แข่งใช้อีเวนต์',
  'play up to 2 {Rocks Pirates} type cards with different card names and a total cost of 9 or less from your hand':
    'ลงการ์ดประเภท Rocks Pirates จากมือเรา สูงสุด 2 ใบ (ชื่อการ์ดไม่ซ้ำกัน, คอสต์รวมกันไม่เกิน 9)',
  'draw card(s) so that you have 3 cards in your hand and then play up to 1 blue [Impel Down] type Character card with a cost of 6 or less from your hand':
    'จั่วจนมีการ์ดบนมือ 3 ใบ แล้วลงตัวละครจากมือเรา สูงสุด 1 ใบ (สีน้ำเงิน, ประเภท Impel Down, คอสต์ 6 หรือต่ำกว่า)',
  'draw cards equal to the number of cards trashed': 'จั่วเท่าจำนวนที่ทิ้งไป',
  'draw cards equal to the number you placed at the bottom of your deck':
    'จั่วเท่าจำนวนที่วางใต้เด็ค',
  'draw cards equal to the number you returned to your deck':
    'จั่วเท่าจำนวนที่คืนเข้าเด็ค',
  'during the turn in which a card in your hand is trashed by an effect, give this card in your hand 3 cost':
    'ในเทิร์นที่การ์ดบนมือเราถูกทิ้งด้วยเอฟเฟกต์ ลดคอสต์การ์ดใบนี้บนมือลง 3',
  'for every DON!! card rested this way, this Leader or up to 1 of your "Straw Hat Crew" type Characters gains +2000 power':
    'ทุก DON!! 1 ใบที่จับนอนด้วยวิธีนี้ ลีดเดอร์นี้หรือตัวละครประเภท Straw Hat Crew ของเรา สูงสุด 1 ใบ พลัง +2000',
  "for every {Straw Hat Crew} type card on your field, give up to 1 of your opponent's Characters 1000 power":
    'ทุกการ์ดประเภท Straw Hat Crew บนสนามเรา 1 ใบ ลดพลังตัวละครของคู่แข่ง สูงสุด 1 ใบ ลง 1000',
  "give up to 1 DON!! card from its owner's cost area to its owner's Leader or 1 of their Characters":
    'เอา DON!! ในคอสต์แอเรียของผู้เล่นคนใดก็ได้ สูงสุด 1 ใบ ไปติดให้ลีดเดอร์หรือตัวละคร 1 ใบของผู้เล่นคนนั้น',
  "give up to 1 rested DON!! card to its owner's Leader or 1 of their Characters":
    'ติด DON!! ที่นอนอยู่ไม่เกิน 1 ใบให้ลีดเดอร์หรือตัวละคร 1 ใบของเจ้าของ DON!! ใบนั้น',
  'give up to 1 rested DON!! card to each of your [Alabasta] type Characters':
    'ติด DON!! ที่นอนอยู่ให้ตัวละครประเภท Alabasta ของเราทุกใบ ใบละไม่เกิน 1 ใบ',
  "give all of your opponent's Characters -1000 power during this turn for every DON!! card given to that Character":
    'ลดพลังตัวละครของคู่แข่งทั้งหมดลง 1000 ต่อ DON!! ทุก 1 ใบที่ติดอยู่กับใบนั้น ในเทิร์นนี้',
  "give that Character 1000 power during this turn instead of that Character being K.O.'d":
    'ลดพลังตัวละครตัวนั้นลง 1000 ในเทิร์นนี้ แทนการถูก K.O.',
  "K.O. up to 1 of your opponent's Characters with a cost of 6 or less, or return it to the owner's hand":
    'เลือกตัวละครของคู่แข่ง สูงสุด 1 ใบ (คอสต์ 6 หรือต่ำกว่า) แล้ว K.O. หรือเด้งกลับมือเจ้าของ',
  "kurozumi Clan type Characters other than your [Kurozumi Semimaru] cannot be K.O.'d in battle":
    'ตัวละครประเภท Kurozumi Clan ของเรา ยกเว้น Kurozumi Semimaru ไม่ถูก K.O. จากการแบทเทิล',
  'look at all of your Life cards and place them back in your Life area in any order':
    'ดูไลฟ์ของเราทั้งหมด แล้ววางกลับโดยเรียงลำดับเองได้',
  'look at all your Life cards and place them back in your Life area in any order':
    'ดูไลฟ์ของเราทั้งหมด แล้ววางกลับโดยเรียงลำดับเองได้',
  "look at all of your opponent's Life cards and place them back in their Life area in any order":
    'ดูไลฟ์ของคู่แข่งทั้งหมด แล้ววางกลับโดยเรียงลำดับเองได้',
  'look at all your Life cards': 'ดูไลฟ์ของเราทั้งหมด',
  'look at the top 5 cards of your deck': 'ดูการ์ดบนเด็ค 5 ใบ',
  "look at up to 1 card from the top of your opponent's Life cards, and place it at the top or bottom of the Life cards":
    'ดูไลฟ์ใบบนสุดของคู่แข่ง สูงสุด 1 ใบ แล้ววางกลับบนสุดหรือล่างสุด',
  'place 1 at the top of your deck and place the rest back in your Life area in any order':
    'วาง 1 ใบไว้บนสุดของเด็ค ที่เหลือวางกลับเป็นไลฟ์ เรียงเองได้',
  'place 1 card at the top of your deck and place the rest back in your Life area in any order':
    'วาง 1 ใบไว้บนสุดของเด็ค ที่เหลือวางกลับเป็นไลฟ์ เรียงเองได้',
  "place the 1 Character played by this effect at the bottom of the owner's deck":
    'ส่งตัวละครที่ลงด้วยเอฟเฟกต์นี้ไปใต้เด็คเจ้าของ',
  "place up to 1 card from your opponent's Life area at the bottom of the owner's deck":
    'ส่งไลฟ์ของคู่แข่ง สูงสุด 1 ใบ ไปใต้เด็คเจ้าของ',
  "negate the effect of up to 1 of each of your opponent's Leader and Character cards":
    'เอฟเฟกต์ของลีดเดอร์และตัวละครของคู่แข่ง อย่างละไม่เกิน 1 ใบ ใช้ไม่ได้',
  "once per turn, this Character cannot be K.O.'d by your opponent's effects":
    'เทิร์นละครั้ง ตัวละครนี้ไม่ถูก K.O. ด้วยเอฟเฟกต์ของคู่แข่ง',
  'play 1 card and play the other card rested': 'ลง 1 ใบ และลงอีกใบแบบนอน',
  'play 1 of the revealed cards and play the other card rested':
    'ลงการ์ดที่เปิด 1 ใบ และลงอีกใบแบบนอน',
  'play up to 1 "Big Mom Pirates" type Character card with a cost equal to or less than the number of DON!! cards on your opponent\'s field other than [Charlotte Smoothie] from your hand':
    'ลงตัวละครจากมือเรา สูงสุด 1 ใบ (ประเภท Big Mom Pirates, คอสต์ไม่เกินจำนวน DON!! บนสนามคู่แข่ง, ยกเว้น Charlotte Smoothie)',
  'play up to 1 [Enel] with a cost of 7 or less life from your hand or trash':
    'ลง Enel จากมือหรือแทรชเรา สูงสุด 1 ใบ (คอสต์ 7 หรือต่ำกว่า)',
  'play up to 1 each of [Sabo], [Portgas.D.Ace], and [Monkey.D.Luffy] with a cost of 2 from your hand':
    'ลง Sabo, Portgas.D.Ace และ Monkey.D.Luffy จากมือเรา ชื่อละไม่เกิน 1 ใบ (คอสต์ 2)',
  'play up to 1 [Absalom], up to 1 [Dr. Hogback], and up to 1 [Perona], with a cost of 4 or less from your trash':
    'ลง Absalom, Dr. Hogback และ Perona จากแทรชเรา ชื่อละไม่เกิน 1 ใบ (คอสต์ 4 หรือต่ำกว่า)',
  'play up to 1 Character card with 5000 to 7000 power and the same card name as the trashed card from your trash':
    'ลงตัวละครจากแทรชเรา สูงสุด 1 ใบ (พลัง 5000 ถึง 7000, ชื่อเดียวกับการ์ดที่ทิ้ง)',
  'play up to 1 Character card with a cost of 5 or less that is either [Perona] or has the attribute from your hand':
    'ลงตัวละครจากมือเรา สูงสุด 1 ใบ (คอสต์ 5 หรือต่ำกว่า, เป็น Perona หรือมีคุณสมบัติตามที่ระบุบนการ์ด)',
  "play up to 1 [Charlotte Katakuri] from your hand with a cost of 3 or more that is equal to or less than the number of DON!! cards on your opponent's field":
    'ลง Charlotte Katakuri จากมือเรา สูงสุด 1 ใบ (คอสต์ 3 หรือสูงกว่า แต่ไม่เกินจำนวน DON!! บนสนามคู่แข่ง)',
  'play up to 1 [Muggy Kingdom] type or "Slash" attribute Character card with a cost of 4 or less other than [Dracule Mihawk] from your hand rested':
    'ลงตัวละครจากมือเราแบบนอน สูงสุด 1 ใบ (ประเภท Muggy Kingdom หรือคุณสมบัติ Slash, คอสต์ 4 หรือต่ำกว่า, ยกเว้น Dracule Mihawk)',
  'your opponent plays up to 1 Character card with a cost of 4 or less from their hand':
    'คู่แข่งลงตัวละครจากมือของตัวเอง สูงสุด 1 ใบ (คอสต์ 4 หรือต่ำกว่า)',
  'return all cards in your hand to your deck and shuffle your deck':
    'คืนการ์ดบนมือเราทั้งหมดเข้าเด็ค แล้วสับเด็ค',
  'your opponent returns all cards in their hand to their deck and shuffles their deck':
    'คู่แข่งคืนการ์ดบนมือทั้งหมดเข้าเด็คของตัวเอง แล้วสับเด็ค',
  "return up to 1 Character with a cost of 1 or less to the owner's hand or place it at the bottom of their deck":
    'เด้งตัวละคร สูงสุด 1 ใบ (คอสต์ 1 หรือต่ำกว่า) กลับมือเจ้าของ หรือส่งไปใต้เด็คเจ้าของ',
  "return up to 1 Character with a cost of 2 or less to the owner's hand or the bottom of their deck":
    'เด้งตัวละคร สูงสุด 1 ใบ (คอสต์ 2 หรือต่ำกว่า) กลับมือเจ้าของ หรือส่งไปใต้เด็คเจ้าของ',
  'return 20 cards from your trash to your deck and shuffle it':
    'คืนการ์ดในแทรชเรา 20 ใบเข้าเด็ค แล้วสับเด็ค',
  'return 1 or more DON!! cards from your field to your DON!! deck':
    'คืน DON!! บนสนามเรา 1 ใบขึ้นไปกลับเด็ค DON!!',
  'return 2 total of your currently given DON!! cards to your cost area rested':
    'เอา DON!! ที่ติดอยู่ของเรารวม 2 ใบ กลับคอสต์แอเรียแบบนอน',
  'at the end of this turn, return DON!! cards from your field to your DON!! deck until you have the same number of DON!! cards on your field as your opponent':
    'ตอนจบเทิร์นนี้ คืน DON!! บนสนามเรากลับเด็ค DON!! จนมีจำนวนเท่ากับคู่แข่ง',
  'your opponent may return 1 of their active DON!! cards to their DON!! deck':
    'คู่แข่งเลือกคืน DON!! ที่ตั้งอยู่ของตัวเอง 1 ใบกลับเด็ค DON!! ได้',
  'reveal 1 card from the top of your Life cards': 'เปิดไลฟ์ใบบนสุดของเรา 1 ใบ',
  'reveal up to 1 card from the top of your Life cards':
    'เปิดไลฟ์ใบบนสุดของเรา สูงสุด 1 ใบ',
  'select up to 1 {Thriller Bark Pirates} type Character with a cost of 4 or less from your trash and play it or add it to the top of your Life cards face-up':
    'เลือกตัวละครจากแทรชเรา สูงสุด 1 ใบ (ประเภท Thriller Bark Pirates, คอสต์ 4 หรือต่ำกว่า) แล้วลงสนาม หรือวางบนสุดของไลฟ์เราแบบหงาย',
  'select up to 1 "Egghead" type card with a cost of 5 or less from your hand and play it or add it to the top of your Life cards face-up':
    'เลือกการ์ดจากมือเรา สูงสุด 1 ใบ (ประเภท Egghead, คอสต์ 5 หรือต่ำกว่า) แล้วลงสนาม หรือวางบนสุดของไลฟ์เราแบบหงาย',
  "select up to 2 of your opponent's Characters, and give 1 Character 3000 power and the other 2000 power":
    'เลือกตัวละครของคู่แข่ง สูงสุด 2 ใบ ลดพลังใบหนึ่งลง 3000 และอีกใบลง 2000',
  "set the cost of up to 1 of your opponent's Characters with no base effect to 0":
    'ทำให้คอสต์ของตัวละครคู่แข่งที่ไม่มีเอฟเฟกต์ตั้งต้น สูงสุด 1 ใบ เป็น 0',
  "set the power of up to 1 of your opponent's Characters to 0":
    'ทำให้พลังของตัวละครคู่แข่ง สูงสุด 1 ใบ เป็น 0',
  'swap the base power of the selected Characters with each other':
    'สลับพลังตั้งต้นของตัวละครที่เลือกกัน',
  'swap the base power of the selected cards with each other':
    'สลับพลังตั้งต้นของการ์ดที่เลือกกัน',
  'the cost of playing [Celestial Dragons] type Character cards with a cost of 2 or more from your hand will be reduced by 1':
    'ลงตัวละครประเภท Celestial Dragons คอสต์ 2 หรือสูงกว่าจากมือ จ่ายคอสต์น้อยลง 1',
  'the cost of playing {Holy Knights of God} or {Five Elders} type Character cards with a cost of 2 or more from your hand will be reduced by 1':
    'ลงตัวละครประเภท Holy Knights of God หรือ Five Elders คอสต์ 2 หรือสูงกว่าจากมือ จ่ายคอสต์น้อยลง 1',
  'the counter of all of your Character cards with 8000 power in your hand becomes +2000':
    'เคาน์เตอร์ของตัวละครพลัง 8000 บนมือเราทั้งหมดเป็น +2000',
  'the next time you play [Trafalgar Law] with a cost of 4 or more from your hand during this turn, the cost will be reduced by 2':
    'ครั้งถัดไปที่ลง Trafalgar Law คอสต์ 4 หรือสูงกว่าจากมือในเทิร์นนี้ จ่ายคอสต์น้อยลง 2',
  'the next time you play a [Land of Wano] type Character card with a cost of 3 or more from your hand during this turn, the cost will be reduced by 1':
    'ครั้งถัดไปที่ลงตัวละครประเภท Land of Wano คอสต์ 3 หรือสูงกว่าจากมือในเทิร์นนี้ จ่ายคอสต์น้อยลง 1',
  'this Character cannot attack a Leader on the turn in which it is played':
    'ตัวละครนี้โจมตีลีดเดอร์ไม่ได้ในเทิร์นที่ลง',
  'this Character cannot attack unless there is a Character with 12000 base power or more':
    'ตัวละครนี้โจมตีไม่ได้ เว้นแต่มีตัวละครพลังตั้งต้น 12000 หรือสูงกว่าบนสนาม',
  'this Character cannot attack unless your opponent has 2 or more Characters with a base power of 5000 or more':
    'ตัวละครนี้โจมตีไม่ได้ เว้นแต่คู่แข่งมีตัวละครพลังตั้งต้น 5000 หรือสูงกว่า 2 ใบขึ้นไป',
  "this Leader cannot attack your opponent's Characters with a base cost of 7 or less":
    'ลีดเดอร์นี้โจมตีตัวละครคู่แข่งคอสต์ตั้งต้น 7 หรือต่ำกว่าไม่ได้',
  'you cannot attack a Leader': 'เราโจมตีลีดเดอร์ไม่ได้',
  "this Character's base power becomes the same as the power of your opponent's attacking Leader or Character":
    'พลังตั้งต้นของตัวละครนี้เท่ากับพลังของลีดเดอร์หรือตัวละครคู่แข่งที่กำลังโจมตี',
  "this Character's base power becomes the same as the selected Character's power":
    'พลังตั้งต้นของตัวละครนี้เท่ากับพลังของตัวละครที่เลือก',
  "this Character's base power becomes the same as your opponent's Leader":
    'พลังตั้งต้นของตัวละครนี้เท่ากับลีดเดอร์ของคู่แข่ง',
  "this Character's base power becomes the same as your opponent's Leader's power":
    'พลังตั้งต้นของตัวละครนี้เท่ากับพลังลีดเดอร์ของคู่แข่ง',
  "this Character's base power becomes the same as your Leader's base power":
    'พลังตั้งต้นของตัวละครนี้เท่ากับพลังตั้งต้นลีดเดอร์ของเรา',
  "your monocolored Leader's base power becomes 8000":
    'พลังตั้งต้นของลีดเดอร์สีเดียวของเราเป็น 8000',
  "during your opponent's turn, your Leader's base power becomes 7000":
    'ในเทิร์นคู่แข่ง พลังตั้งต้นของลีดเดอร์เราเป็น 7000',
  'this Leader can only be used in designated events according to the rules':
    'ลีดเดอร์นี้ใช้ได้เฉพาะในงานที่กำหนดเท่านั้น',
  'this Leader is treated as a card with all card names, types, and attributes according to the rules':
    'ถือว่าลีดเดอร์นี้มีชื่อการ์ด ประเภท และคุณสมบัติครบทุกอย่าง',
  'this card in your hand cannot be played by effects':
    'การ์ดใบนี้บนมือ ลงด้วยเอฟเฟกต์ไม่ได้',
  'trash cards from your hand until you have 5 cards in your hand':
    'ทิ้งการ์ดบนมือจนเหลือ 5 ใบ',
  'you and your opponent trash cards from your hands until you each have 5 cards in your hands':
    'เราและคู่แข่งทิ้งการ์ดบนมือจนเหลือฝ่ายละ 5 ใบ',
  'trash the same number of cards from the top of your deck as you did from your hand':
    'ทิ้งการ์ดบนสุดของเด็คลงแทรชเท่าจำนวนที่ทิ้งจากมือ',
  'trash the same number of cards from your hand':
    'ทิ้งการ์ดบนมือเท่ากับจำนวนนั้น',
  'trash cards from the top of your Life cards until you have 1 Life card':
    'ทิ้งไลฟ์ใบบนสุดของเราลงแทรชจนเหลือไลฟ์ 1 ใบ',
  "trash 1 card from the top of each of your and your opponent's Life cards":
    'ทิ้งไลฟ์ใบบนสุดของเราและคู่แข่งลงแทรช ฝ่ายละ 1 ใบ',
  'trash 1 card from your hand or rest 1 of your DON!! cards':
    'ทิ้งการ์ดบนมือ 1 ใบ หรือจับ DON!! ของเรา 1 ใบนอน',
  'trash 1 card from your hand to activate this effect':
    'ทิ้งการ์ดบนมือ 1 ใบเพื่อใช้เอฟเฟกต์นี้',
  'trash this Character with a cost of 20 or more':
    'ทิ้งตัวละครนี้ที่มีคอสต์ 20 หรือสูงกว่าลงแทรช',
  'turn 1 of your face-up Life cards face-down':
    'คว่ำไลฟ์ของเราที่หงายอยู่ 1 ใบ',
  'trigger Play this card': 'ทริกเกอร์: ลงการ์ดใบนี้ได้เลย',
  "under the rules of this game, also treat this card's name as [Trafalgar Law] and [Donquixote Rosinante]":
    'ถือว่าการ์ดนี้ชื่อ Trafalgar Law และ Donquixote Rosinante ด้วย',
  'under the rules of this game, you can only include "East Blue" type cards in your deck and when your deck is reduced to 0, you win the game instead of losing':
    'ใส่ในเด็คได้เฉพาะการ์ดประเภท East Blue และเมื่อเด็คหมด เราชนะแทนที่จะแพ้',
  'under the rules of this game, you cannot include Events with a cost of 2 or more in your deck and at the start of the game, play up to 1 [Mary Geoise] type Stage card from your deck':
    'ใส่อีเวนต์คอสต์ 2 หรือสูงกว่าในเด็คไม่ได้ และตอนเริ่มเกม ลงสเตจประเภท Mary Geoise จากเด็คได้สูงสุด 1 ใบ',
  'under the rules of this game, you cannot include cards with a cost of 5 or more in your deck':
    'ใส่การ์ดคอสต์ 5 หรือสูงกว่าในเด็คไม่ได้',
  'under the rules of this game, you do not lose when your deck has 0 cards':
    'เราไม่แพ้เมื่อเด็คหมด',
  'under the rules of this game, your DON!! deck consists of 6 cards':
    'เด็ค DON!! ของเรามี 6 ใบ',
  "until the end of your opponent's next turn, none of the selected Characters can attack unless your opponent trashes 2 cards from their hand whenever they attack":
    'จนจบเทิร์นหน้าของคู่แข่ง ตัวละครที่เลือกโจมตีไม่ได้ เว้นแต่คู่แข่งทิ้งการ์ดบนมือ 2 ใบทุกครั้งที่โจมตี',
  'up to 3 of your Characters with both the {Revolutionary Army} type and a [Trigger] gain +2000 power':
    'ตัวละครของเรา สูงสุด 3 ใบ (ประเภท Revolutionary Army และมีทริกเกอร์) พลัง +2000',
  'up to 1 of your Characters without an [On Play] effect and with a cost of 8 or less gains [Rush]':
    'ตัวละครของเรา สูงสุด 1 ใบ (ไม่มีเอฟเฟกต์ "เมื่อลงสนาม", คอสต์ 8 หรือต่ำกว่า) ได้รัช',
  'up to 1 of your [Monkey.D.Luffy] Characters or up to 1 of your Characters with a type including "Whitebeard Pirates", with 8000 power or more, gains [Rush]':
    'Monkey.D.Luffy หรือตัวละครที่มีประเภท Whitebeard Pirates ของเรา สูงสุด 1 ใบ (พลัง 8000 หรือสูงกว่า) ได้รัช',
  'up to 1 of your [Monkey.D.Luffy] Characters gains [Rush Character] and the "Slash" attribute':
    'Monkey.D.Luffy ของเรา สูงสุด 1 ใบ ได้รัช (ตัวละคร) และคุณสมบัติ Slash',
  "at the end of this turn, up to 1 rested Character with 3 or more DON!! cards given will not become active in your opponent's next Refresh Phase":
    'ตอนจบเทิร์นนี้ ตัวละครที่นอนอยู่และมี DON!! ติดอยู่ 3 ใบขึ้นไป สูงสุด 1 ใบ จะไม่ตั้งขึ้นในรีเฟรชเฟสหน้าของคู่แข่ง',
  "at the end of this battle, place this Character at the bottom of the owner's deck":
    'จบแบทเทิลนี้ ส่งตัวละครนี้ไปใต้เด็คเจ้าของ',
  "all Characters with a cost of 5 or less do not become active in your and your opponent's Refresh Phases":
    'ตัวละครคอสต์ 5 หรือต่ำกว่าทั้งหมด ไม่ตั้งขึ้นในรีเฟรชเฟสของทั้งสองฝ่าย',
  'your Character cards are played rested': 'ตัวละครของเราลงสนามแบบนอน',
  'your Leader and all of your Characters that do not have a type including "Roger Pirates" have their effects negated':
    'เอฟเฟกต์ของลีดเดอร์และตัวละครทั้งหมดของเราที่ไม่มีประเภท Roger Pirates ใช้ไม่ได้',
  'your Leader with the {Cross Guild} type or a type including "Baroque Works" gains [Unblockable]':
    'ลีดเดอร์ของเราที่เป็นประเภท Cross Guild หรือมีประเภท Baroque Works ได้บล็อกไม่ได้',
  'your face-up Life cards are placed at the bottom of your deck instead of being added to your hand, according to the rules':
    'ไลฟ์ของเราที่หงายอยู่จะไปใต้เด็คแทนที่จะขึ้นมือ',
  'you lose at the end of the turn in which your deck becomes 0 cards':
    'เราแพ้ตอนจบเทิร์นที่เด็คหมด',
  'you win the game': 'เราชนะเกม',
  'you win the game instead of losing, according to the rules':
    'เราชนะเกมแทนที่จะแพ้',
  'you take 1 damage': 'เรารับ 1 ดาเมจ',
  'take an extra turn after this one': 'ได้เล่นอีก 1 เทิร์นต่อจากเทิร์นนี้',
  'you cannot add Life cards to your hand using your own effects':
    'เราเอาไลฟ์ขึ้นมือด้วยเอฟเฟกต์ของเราเองไม่ได้',
  'you cannot draw cards using your own effects':
    'เราจั่วด้วยเอฟเฟกต์ของเราเองไม่ได้',
  'you cannot play any Character cards on your field': 'เราลงตัวละครไม่ได้',
  'you cannot play cards from your hand': 'เราลงการ์ดจากมือไม่ได้',
  'you cannot set DON!! cards as active using Character effects':
    'เราตั้ง DON!! ขึ้นด้วยเอฟเฟกต์ตัวละครไม่ได้',
  'your opponent cannot activate [Blocker] when the card given these DON!! cards attacks':
    'เมื่อการ์ดที่ได้ติด DON!! เหล่านี้โจมตี คู่แข่งใช้บล็อกเกอร์ไม่ได้',
  'your opponent cannot activate [Blocker] whenever your Leader attacks':
    'ทุกครั้งที่ลีดเดอร์เราโจมตี คู่แข่งใช้บล็อกเกอร์ไม่ได้',
  'your opponent cannot activate a [Blocker] Character that has 2000 or less power':
    'คู่แข่งใช้บล็อกเกอร์ของตัวละครพลัง 2000 หรือต่ำกว่าไม่ได้',
  'your opponent cannot activate a [Blocker] Character that has 5000 or more power':
    'คู่แข่งใช้บล็อกเกอร์ของตัวละครพลัง 5000 หรือสูงกว่าไม่ได้',
  'your opponent cannot activate up to 1 [Blocker] Character that has 4000 power or less':
    'คู่แข่งใช้บล็อกเกอร์ของตัวละครพลัง 4000 หรือต่ำกว่า สูงสุด 1 ใบ ไม่ได้',
  'your opponent chooses 1 card from their hand and trashes it':
    'คู่แข่งเลือกทิ้งการ์ดบนมือตัวเอง 1 ใบ',
  'your opponent chooses 1 card from your hand':
    'คู่แข่งเลือกการ์ดบนมือเรา 1 ใบ',
  "your opponent chooses 1 of their Character with a cost of 6 or less and return to the owner's hand":
    'คู่แข่งเลือกตัวละครของตัวเองคอสต์ 6 หรือต่ำกว่า 1 ใบ เด้งกลับมือเจ้าของ',
  'your opponent chooses one': 'คู่แข่งเลือก 1 ข้อ',
  'choose one': 'เลือก 1 ข้อ',
  'your opponent may trash 1 card from the top of their Life cards':
    'คู่แข่งเลือกทิ้งไลฟ์ใบบนสุดของตัวเอง 1 ใบได้',
  'your opponent may trash 3 cards from their hand':
    'คู่แข่งเลือกทิ้งการ์ดบนมือ 3 ใบได้',
  'they trash 4 cards from their hand': 'คู่แข่งทิ้งการ์ดบนมือ 4 ใบ',
  'they place 2 cards from their hand at the bottom of their deck in any order':
    'คู่แข่งวางการ์ดบนมือ 2 ใบใต้เด็คของตัวเอง เรียงเองได้',
  'your opponent trashes 1 card from their hand and reveals their hand':
    'คู่แข่งทิ้งการ์ดบนมือ 1 ใบ แล้วเปิดการ์ดบนมือให้ดู',
  'your opponent must place 1 card from their hand at the bottom of their deck':
    'คู่แข่งต้องวางการ์ดบนมือ 1 ใบใต้เด็คของตัวเอง',
  'your opponent places 1 card from your hand at the bottom of their deck':
    'คู่แข่งวางการ์ดบนมือ 1 ใบใต้เด็คของเจ้าของ',
  'your opponent draws 1 card': 'คู่แข่งจั่ว 1 ใบ',
  'your opponent draws 5 cards': 'คู่แข่งจั่ว 5 ใบ',
  'your opponent rests 1 of their active DON!! cards at the start of their next Main Phase':
    'คู่แข่งต้องจับ DON!! ที่ตั้งอยู่ของตัวเอง 1 ใบนอน ตอนเริ่มเมนเฟสหน้าของคู่แข่ง',
  'your opponent reveals that card': 'คู่แข่งเปิดการ์ดใบนั้น',
  'your opponent reveals those cards': 'คู่แข่งเปิดการ์ดเหล่านั้น',
  'activate the [Main] effect of up to 1 Event card with a cost of 7 or less in your trash':
    'ใช้เอฟเฟกต์ "ใช้ในเมนเฟส" ของอีเวนต์คอสต์ 7 หรือต่ำกว่าในแทรชเรา สูงสุด 1 ใบ',
  'If you would take damage, you may trash this Character instead':
    'ถ้าเราจะรับดาเมจ เลือกทิ้งตัวละครนี้ลงแทรชแทนได้',
  "If your Character with 5000 power or more would be K.O.'d, you may give that Character 1000 power during this turn instead of that Character being K.O.'d":
    'ถ้าตัวละครของเราพลัง 5000 หรือสูงกว่าจะถูก K.O. เลือกลดพลังตัวละครตัวนั้นลง 1000 ในเทิร์นนี้แทนได้',
  'this effect is negated': 'เอฟเฟกต์นี้ใช้ไม่ได้',

  'this effect can be activated at the start of your turn':
    'ใช้เอฟเฟกต์นี้ได้ตอนเริ่มเทิร์นเรา',
  "draw 1 card, look at up to 1 card from the top of your opponent's Life cards, and place it at the top or bottom of the Life cards":
    'จั่ว 1 ใบ แล้วดูไลฟ์ใบบนสุดของคู่แข่ง สูงสุด 1 ใบ แล้ววางกลับบนสุดหรือล่างสุด',
  'reveal 1 card from the top of your deck, play up to 1 Character card with a cost of 2, and place the rest at the top or bottom of your deck':
    'เปิดการ์ดบนสุดของเด็ค 1 ใบ ลงตัวละครคอสต์ 2 ได้สูงสุด 1 ใบ ที่เหลือวางบนหรือใต้เด็ค',
  'all of your [Land of Wano] type Character cards without a Counter have a +1000 Counter, according to the rules':
    'ตัวละครประเภท Land of Wano ของเราที่ไม่มีเคาน์เตอร์ ถือว่ามีเคาน์เตอร์ +1000',
  "you may select your opponent's Character with a cost of 6 or less instead":
    'เลือกตัวละครคู่แข่งคอสต์ 6 หรือต่ำกว่าแทนได้',

  // Conditions
  'your Leader has the "Red-Haired Pirates" type or is [Uta]':
    'ลีดเดอร์เราเป็นประเภท Red-Haired Pirates หรือคือ Uta',
  'your Leader is [Sabo], [Portgas.D.Ace] or [Monkey.D.Luffy]':
    'ลีดเดอร์เราคือ Sabo, Portgas.D.Ace หรือ Monkey.D.Luffy',
  'your Leader has the "Fish-Man" type, you have 3 or less Life cards and your opponent has 5 or more rested cards':
    'ลีดเดอร์เราเป็นประเภท Fish-Man, เรามีไลฟ์ 3 ใบหรือน้อยกว่า และคู่แข่งมีการ์ดนอนอยู่ 5 ใบขึ้นไป',
  'a Character is rested by your effect':
    'มีตัวละครถูกจับนอนด้วยเอฟเฟกต์ของเรา',
  'all of your DON!! cards are rested': 'DON!! ของเรานอนอยู่ทั้งหมด',
  'either you or your opponent has 10 DON!! cards on the field':
    'เราหรือคู่แข่งมี DON!! บนสนาม 10 ใบ',
  'either you or your opponent has 0 Life cards':
    'เราหรือคู่แข่งไม่มีไลฟ์เหลือ',
  "it is your opponent's turn": 'เป็นเทิร์นของคู่แข่ง',
  'it is your second turn or later': 'เป็นเทิร์นที่ 2 ของเราเป็นต้นไป',
  'that Leader or Character attacks during this turn':
    'ลีดเดอร์หรือตัวละครใบนั้นโจมตีในเทิร์นนี้',
  'the selected Character attacks during this turn':
    'ตัวละครที่เลือกโจมตีในเทิร์นนี้',
  'the selected card attacks during this turn': 'การ์ดที่เลือกโจมตีในเทิร์นนี้',
  'the chosen Character has a cost equal to the number of DON!! cards given to it':
    'ตัวละครที่เลือกมีคอสต์เท่ากับจำนวน DON!! ที่ติดอยู่',
  "the number of DON!! cards on your field is at least 2 less than the number on your opponent's field":
    'DON!! บนสนามเราน้อยกว่าคู่แข่งตั้งแต่ 2 ใบขึ้นไป',
  "the number of DON!! cards on your field is at least 6 less than the number on your opponent's field":
    'DON!! บนสนามเราน้อยกว่าคู่แข่งตั้งแต่ 6 ใบขึ้นไป',
  "the number of cards in your hand is at least 3 less than the number in your opponent's hand":
    'การ์ดบนมือเราน้อยกว่าคู่แข่งตั้งแต่ 3 ใบขึ้นไป',
  "the number of your Characters is at least 2 less than the number of your opponent's Characters":
    'ตัวละครของเราน้อยกว่าคู่แข่งตั้งแต่ 2 ใบขึ้นไป',
  "the number of your Life cards is equal to or less than the number of your opponent's Life cards":
    'ไลฟ์เราไม่มากกว่าไลฟ์คู่แข่ง',
  'the revealed card has the chosen cost': 'การ์ดที่เปิดมีคอสต์ตรงกับที่ทาย',
  'there are 10 or more cards': 'มีการ์ด 10 ใบขึ้นไป',
  'they do not': 'คู่แข่งไม่ทำ',
  "this Character battles your opponent's Character":
    'ตัวละครนี้แบทเทิลกับตัวละครคู่แข่ง',
  "this Leader battles your opponent's Character during this turn":
    'ลีดเดอร์นี้แบทเทิลกับตัวละครคู่แข่งในเทิร์นนี้',
  'the total cost of your Characters is 5 or more':
    'คอสต์รวมของตัวละครเราตั้งแต่ 5 ขึ้นไป',
  'you do not have 5 Characters with a cost of 5 or more':
    'เราไม่ได้มีตัวละครคอสต์ 5 หรือสูงกว่าครบ 5 ใบ',
  'you have 0 DON!! cards on your field or 8 or more DON!! cards on your field':
    'เราไม่มี DON!! บนสนามเลย หรือมี 8 ใบขึ้นไป',
  'you have 0 or 3 or more DON!! cards on your field':
    'เราไม่มี DON!! บนสนามเลย หรือมี 3 ใบขึ้นไป',
  "haven't drawn a card using this Leader's effect during this turn":
    'เทิร์นนี้ยังไม่ได้จั่วด้วยเอฟเฟกต์ของลีดเดอร์นี้',
  '5 or less cards in your hand': 'เรามีการ์ดบนมือ 5 ใบหรือน้อยกว่า',
  'you have [Gecko Moria] with 10000 power or more on your field and there are no other [Oars] cards':
    'เรามี Gecko Moria พลัง 10000 หรือสูงกว่าบนสนาม และไม่มี Oars ใบอื่น',
  'you have a total of 4 or less cards in your Life area and hand':
    'ไลฟ์กับการ์ดบนมือเรารวมกัน 4 ใบหรือน้อยกว่า',
  'you have activated an Event with a base cost of 3 or more during this turn':
    'เทิร์นนี้เราใช้อีเวนต์คอสต์ตั้งต้น 3 หรือสูงกว่าไปแล้ว',
  'you have any DON!! cards given': 'เรามี DON!! ติดอยู่กับการ์ด',
  'your opponent has any DON!! cards given': 'คู่แข่งมี DON!! ติดอยู่กับการ์ด',
  'you have any DON!! cards on your field': 'เรามี DON!! บนสนาม',
  'you have any active DON!! cards': 'เรามี DON!! ที่ตั้งอยู่',
  'you have less Characters than your opponent': 'ตัวละครเราน้อยกว่าคู่แข่ง',
  'you have less Life cards than your opponent': 'ไลฟ์เราน้อยกว่าคู่แข่ง',
  'your opponent has more DON!! cards on their field than you':
    'คู่แข่งมี DON!! บนสนามมากกว่าเรา',
  'your have 2 or less Life cards': 'เรามีไลฟ์ 2 ใบหรือน้อยกว่า',
  'your Leader has 7000 power or more and the "Kid Pirates" type':
    'ลีดเดอร์เราเป็นประเภท Kid Pirates และพลัง 7000 หรือสูงกว่า',
  'have 10 DON!! cards on your field': 'เรามี DON!! บนสนาม 10 ใบ',
  'is active': 'ตั้งอยู่',
  'your Leader has the {Cross Guild} type or a type including "Baroque Works"':
    'ลีดเดอร์เราเป็นประเภท Cross Guild หรือมีประเภท Baroque Works',
  'your Leader has the "Land of Wano" type or is [Portgas.D.Ace]':
    'ลีดเดอร์เราเป็นประเภท Land of Wano หรือคือ Portgas.D.Ace',
  'your Leader has the "FILM" type or the "Strike" attribute':
    'ลีดเดอร์เราเป็นประเภท FILM หรือมีคุณสมบัติ Strike',
  'your Leader is {Sugar}': 'ลีดเดอร์เราคือ Sugar',
  'your Leader is [Edward.Newgate] or has the {Land of Wano} type':
    'ลีดเดอร์เราคือ Edward.Newgate หรือเป็นประเภท Land of Wano',
  'your Leader is [Boa Hancock] or multicolored':
    'ลีดเดอร์เราคือ Boa Hancock หรือมีหลายสี',
  'your Leader\'s card name includes "Ace"': 'ชื่อลีดเดอร์เรามีคำว่า Ace',
  "your Leader's colors include blue": 'ลีดเดอร์เรามีสีน้ำเงิน',
  'your deck has 0 cards': 'เด็คเราหมด',
  "your opponent's Character has been K.O.'d during this turn":
    'เทิร์นนี้มีตัวละครคู่แข่งถูก K.O. แล้ว',

  // Events
  '2 or more DON!! cards on your field are returned to your DON!! deck':
    ' DON!! บนสนามเรา 2 ใบขึ้นไปกลับเด็ค DON!!',
  'a DON!! card on your field is returned to your DON!! deck':
    ' DON!! บนสนามเรากลับเด็ค DON!!',
  'a DON!! card on your field is returned to your DON!! deck by your effect':
    ' DON!! บนสนามเรากลับเด็ค DON!! ด้วยเอฟเฟกต์ของเรา',
  'a Character is played from your trash': 'มีตัวละครลงสนามจากแทรชเรา',
  'a {Land of Wano} type Character card is played from your trash':
    'มีตัวละครประเภท Land of Wano ลงสนามจากแทรชเรา',
  'a [Trigger] activates': 'มีการใช้ทริกเกอร์',
  'a card is added to your hand from your Life': 'ไลฟ์ของเราขึ้นมือ',
  "a card is removed from your opponent's Life cards":
    'ไลฟ์ของคู่แข่งถูกนำออกไป',
  "a card is removed from your or your opponent's Life cards":
    'ไลฟ์ของเราหรือคู่แข่งถูกนำออกไป',
  'a card is trashed from your hand by an effect':
    'การ์ดบนมือเราถูกทิ้งด้วยเอฟเฟกต์',
  "a card is trashed from your hand by your [Marshall.D.Teach] Leader's effect":
    'การ์ดบนมือเราถูกทิ้งด้วยเอฟเฟกต์ของลีดเดอร์ Marshall.D.Teach ของเรา',
  'a card is trashed from your hand by your "Navy" type card\'s effect':
    'การ์ดบนมือเราถูกทิ้งด้วยเอฟเฟกต์ของการ์ดประเภท Navy ของเรา',
  'this Character battles "Strike" attribute Characters':
    'ตัวละครนี้แบทเทิลกับตัวละครคุณสมบัติ Strike',
  "this Character battles and K.O.'s your opponent's Character":
    'ตัวละครนี้แบทเทิลและ K.O. ตัวละครคู่แข่งได้',
  'this Character becomes rested': 'ตัวละครนี้นอนลง',
  "this Character's attack deals damage to your opponent's Life":
    'ตัวละครนี้โจมตีเข้าไลฟ์คู่แข่ง',
  "this Leader's attack deals damage to your opponent's Life":
    'ลีดเดอร์นี้โจมตีเข้าไลฟ์คู่แข่ง',
  "you deal damage to your opponent's Life": 'เราทำดาเมจเข้าไลฟ์คู่แข่ง',
  "this Leader attacks your opponent's Leader":
    'ลีดเดอร์นี้โจมตีลีดเดอร์คู่แข่ง',
  'this Leader or 1 of your Characters is given a DON!! card':
    'ลีดเดอร์นี้หรือตัวละครของเราได้ติด DON!!',
  'you activate an Event': 'เราใช้อีเวนต์',
  'you draw a card outside of your Draw Phase': 'เราจั่วนอกดรอว์เฟส',
  'you only have Characters with a type including "GERMA"':
    'ตัวละครบนสนามเรามีแต่ประเภท GERMA',
  "you take damage or your Character with 6000 base power or more is K.O.'d":
    'เรารับดาเมจ หรือตัวละครของเราพลังตั้งต้น 6000 หรือสูงกว่าถูก K.O.',
  'your deck is reduced to 0': 'เด็คเราหมด',
  'your number of Life cards becomes 0': 'ไลฟ์เราหมด',
  'your opponent activates [Blocker]': 'คู่แข่งใช้บล็อกเกอร์',
  'your opponent activates a [Blocker]': 'คู่แข่งใช้บล็อกเกอร์',
  'your opponent activates [Blocker] or an Event':
    'คู่แข่งใช้บล็อกเกอร์หรืออีเวนต์',
  'your opponent activates an Event or [Blocker]':
    'คู่แข่งใช้บล็อกเกอร์หรืออีเวนต์',
  'your opponent activates an Event': 'คู่แข่งใช้อีเวนต์',
  'your opponent activates an Event or [Trigger]':
    'คู่แข่งใช้อีเวนต์หรือทริกเกอร์',
  'your opponent attacks': 'คู่แข่งโจมตี',
  "your opponent plays a Character with a base cost of 8 or more, or when your opponent plays a Character using a Character's effect":
    'คู่แข่งลงตัวละครคอสต์ตั้งต้น 8 หรือสูงกว่า หรือลงตัวละครด้วยเอฟเฟกต์ของตัวละคร',
  "your opponent's Character is returned to the owner's hand by your effect":
    'ตัวละครคู่แข่งเด้งกลับมือเจ้าของด้วยเอฟเฟกต์ของเรา',

  // What an effect grows with, after "for every"
  'card trashed': 'การ์ดที่ทิ้ง ทุก 1 ใบ',
  'returned Character': 'ตัวละครที่เด้งกลับ ทุก 1 ใบ',
  "Character K.O.'d": 'ตัวละครที่ถูก K.O. ทุก 1 ใบ',
  '3 cards placed at the bottom of your deck': 'การ์ดที่วางใต้เด็ค ทุก 3 ใบ',
  '1 cost on the revealed card': 'คอสต์ของการ์ดที่เปิด ทุก 1 คอสต์',
}
