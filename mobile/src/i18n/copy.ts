import React from 'react';

import { useLocalization } from '../context/LocalizationContext';
import type { ApiFailure } from '../repositories/apiClient';
import { BRAND, type LocalizedText } from '../shared';
import type { AppLanguage } from '../types/profile';
import { directionOf, getDirection } from '.';

/**
 * Every word the app says, both languages side by side, so one can never be added without the
 * other. `{name}` is replaced by the value passed in, and `{app}` by the product's name.
 * The web landing page keeps its own words, because nothing else uses them.
 *
 * Arabic needs a review by a native editor before release. See docs/TASKS.md, C-02.
 */
export const COPY = {
  // Shared
  'common.cancel': { en: 'Cancel', ar: 'إلغاء' },
  'common.back': { en: 'Back', ar: 'رجوع' },
  'common.close': { en: 'Close', ar: 'إغلاق' },
  'common.save': { en: 'Save', ar: 'حفظ' },
  'common.saved': { en: 'Saved.', ar: 'تم الحفظ.' },
  'common.tryAgain': { en: 'Try again', ar: 'حاول مرة أخرى' },
  'common.loading': { en: 'Loading', ar: 'جارٍ التحميل' },
  'common.search': { en: 'Search', ar: 'بحث' },
  'common.member': { en: '{app} member', ar: 'عضو في {app}' },
  'common.seeAll': { en: 'See all', ar: 'عرض الكل' },
  'common.seeAllCount': { en: 'See all {count}', ar: 'عرض الكل ({count})' },
  'common.listComma': { en: ', ', ar: '، ' },
  'crash.title': { en: 'This page stopped working', ar: 'توقفت هذه الصفحة عن العمل' },
  'crash.body': { en: 'That is our mistake, not yours. What you saved is safe.', ar: 'هذا خطأ منا وليس منك. ما حفظته في أمان.' },

  // Navigation
  'demo.name': { en: 'Demo', ar: 'تجربة' },
  'demo.about': { en: 'Everything here is invented and stays in this tab.', ar: 'كل ما هنا خيالي ويبقى في هذه الصفحة.' },
  'demo.as': { en: 'Look around as', ar: 'تصفّح بصفة' },
  'demo.guest': { en: 'Guest', ar: 'زائر' },
  'demo.member': { en: 'Member', ar: 'عضو' },
  'demo.organizer': { en: 'Organizer', ar: 'منظّم' },
  'demo.staff': { en: 'Staff', ar: 'مشرف' },
  'nav.main': { en: 'Main', ar: 'القائمة الرئيسية' },
  'nav.home': { en: 'Home', ar: 'الرئيسية' },
  'nav.explore': { en: 'Explore', ar: 'الاستكشاف' },
  'nav.post': { en: 'Post', ar: 'نشر' },
  'nav.profile': { en: 'Profile', ar: 'الحساب' },
  'nav.yourProfile': { en: '{name}, your profile', ar: '{name}، حسابك' },

  // Names of things the backend sends as ids
  'category.food': { en: 'Food & Drinks', ar: 'مأكولات ومشروبات' },
  'category.coffee': { en: 'Coffee', ar: 'قهوة' },
  'category.study': { en: 'Study & Work', ar: 'دراسة وعمل' },
  'category.outdoors': { en: 'Outdoors', ar: 'خارجي' },
  'category.fishing': { en: 'Fishing', ar: 'الصيد' },
  'category.camping': { en: 'Camping', ar: 'التخييم' },
  'category.events': { en: 'Events', ar: 'فعاليات' },
  'category.family': { en: 'Family', ar: 'عائلة' },
  'category.sights': { en: 'Sights', ar: 'معالم' },
  'category.all': { en: 'Categories', ar: 'الفئات' },
  'quality.title': { en: 'Good for', ar: 'مناسب لـ' },
  'quality.quiet': { en: 'Quiet', ar: 'هادئ' },
  'quality.wifi': { en: 'Good wifi', ar: 'إنترنت جيد' },
  'quality.power': { en: 'Sockets', ar: 'مقابس' },
  'quality.sunset': { en: 'Sunset', ar: 'غروب' },
  'quality.late': { en: 'Late nights', ar: 'سهرة' },
  'quality.tea': { en: 'Tea', ar: 'شاي' },
  'quality.sea': { en: 'By the sea', ar: 'على البحر' },
  'quality.sports': { en: 'Sports', ar: 'رياضة' },
  'plan.free': { en: 'Free', ar: 'مجاني' },
  'plan.organization_basic': { en: 'Basic', ar: 'أساسي' },
  'plan.organization_premium': { en: 'Premium', ar: 'مميز' },
  'planStatus.active': { en: 'Active', ar: 'نشط' },
  'planStatus.trial': { en: 'Trial', ar: 'تجريبي' },
  'planStatus.inactive': { en: 'Inactive', ar: 'غير نشط' },

  // Distance and time
  'time.justNow': { en: 'Just now', ar: 'الآن' },
  'distance.meters': { en: '{value} m away', ar: 'يبعد {value} م' },
  'distance.km': { en: '{value} km away', ar: 'يبعد {value} كم' },

  // Home
  'home.morning': { en: 'Where to first?', ar: 'إلى أين هذا الصباح؟' },
  'home.today': { en: 'Where to today?', ar: 'إلى أين اليوم؟' },
  'home.tonight': { en: 'Where to tonight?', ar: 'إلى أين الليلة؟' },
  'home.searchExample': { en: 'Quiet cafe in Lusail', ar: 'مقهى هادئ في لوسيل' },
  'home.searchHint': { en: 'Search in English or Arabic', ar: 'ابحث بالعربية أو الإنجليزية' },
  'home.fresh': { en: 'Just shared', ar: 'وصلنا للتو' },
  'home.freshLoading': { en: 'Loading what is new', ar: 'جارٍ تحميل الجديد' },
  'home.freshEmpty': { en: 'Nothing new yet. Been somewhere good?', ar: 'لا جديد بعد. هل زرت مكانًا جميلًا؟' },
  'home.share': { en: 'Share an update', ar: 'شارك تحديثًا' },
  'home.tonightAndWeek': { en: 'Tonight and this week', ar: 'الليلة وهذا الأسبوع' },
  'home.comingUp': { en: 'Coming up', ar: 'قريبًا' },
  'home.places': { en: 'Worth the trip', ar: 'تستحق المشوار' },
  'home.saved': { en: 'Your saved places', ar: 'أماكنك المحفوظة' },

  // Explore
  'explore.clear': { en: 'Clear search', ar: 'مسح البحث' },
  'explore.understood': { en: 'What we searched for', ar: 'ما بحثنا عنه' },
  'explore.remove': { en: 'Remove {name}', ar: 'إزالة {name}' },
  'explore.anywhere': { en: 'All of Qatar', ar: 'كل قطر' },
  'explore.nearMe': { en: 'Near me', ar: 'بالقرب مني' },
  'explore.thisMap': { en: 'This part of the map', ar: 'هذا الجزء من الخريطة' },
  'explore.where': { en: 'Where?', ar: 'أين؟' },
  'explore.map': { en: 'Map', ar: 'الخريطة' },
  'explore.list': { en: 'List', ar: 'القائمة' },
  'explore.searchHere': { en: 'Search this area', ar: 'ابحث في هذه المنطقة' },
  'explore.none': { en: 'Nothing matches that yet', ar: 'لا نتائج مطابقة بعد' },
  'explore.noneHint': { en: 'Take a filter away, or look in all of Qatar.', ar: 'أزل أحد عوامل التصفية، أو ابحث في كل قطر.' },
  'explore.missing': { en: 'Is a place missing? Tell us', ar: 'هل ينقصنا مكان؟ أخبرنا' },
  'explore.missingSubject': { en: 'A place that is missing', ar: 'مكان لم أجده' },
  'explore.startOver': { en: 'Start over', ar: 'ابدأ من جديد' },
  // What we did when nothing matched. Always said, never done silently.
  'instead.word': { en: 'Nothing matches “{typed}”. This is for “{word}”.', ar: 'لا نتائج لـ«{typed}». هذه نتائج «{word}».' },
  'instead.kind': { en: 'Nothing says “{typed}” yet. This is for “{kind}”.', ar: 'لا شيء يذكر «{typed}» بعد. هذه نتائج «{kind}».' },
  'instead.without': { en: 'Nothing matches “{typed}”, so we left it out.', ar: 'لا نتائج لـ«{typed}»، فبحثنا من دونها.' },
  'instead.beyond': { en: 'Nothing in {place} yet. The closest come first.', ar: 'لا شيء في {place} بعد. الأقرب يظهر أولًا.' },
  'instead.later.today': { en: 'Nothing is on today. This comes next.', ar: 'لا شيء اليوم. هذا ما يأتي بعده.' },
  'instead.later.weekend': { en: 'Nothing is on this weekend. This comes next.', ar: 'لا شيء في نهاية هذا الأسبوع. هذا ما يأتي بعدها.' },
  'instead.beyondMe': { en: 'Nothing close to you yet. The closest come first.', ar: 'لا شيء بالقرب منك بعد. الأقرب يظهر أولًا.' },
  'when.today': { en: 'Today', ar: 'اليوم' },
  'when.weekend': { en: 'This weekend', ar: 'نهاية الأسبوع' },
  'sort.title': { en: 'Show first', ar: 'اعرض أولًا' },
  'sort.recommended': { en: 'Recommended', ar: 'موصى به' },
  'sort.nearest': { en: 'Nearest', ar: 'الأقرب' },
  'sort.recent': { en: 'Newest', ar: 'الأحدث' },
  'sort.how': { en: 'Why this order?', ar: 'لماذا هذا الترتيب؟' },
  'summary.ask': { en: 'What is {place} like now?', ar: 'كيف الأجواء في {place} الآن؟' },
  'summary.generated': { en: 'Written by AI from {sources}.', ar: 'كتبه الذكاء الاصطناعي من {sources}.' },
  'summary.digest': { en: 'From {sources}.', ar: 'من {sources}.' },

  // Map
  'map.label': { en: 'Map of the results', ar: 'خريطة النتائج' },
  'map.you': { en: 'You are here', ar: 'أنت هنا' },
  'map.zoomIn': { en: 'Zoom in', ar: 'تكبير' },
  'map.zoomOut': { en: 'Zoom out', ar: 'تصغير' },

  // Connection
  'feed.offline': { en: 'You are offline. Showing what was loaded at {time}.', ar: 'أنت غير متصل. نعرض ما تم تحميله {time}.' },
  'feed.offlineNow': { en: 'You are offline. This may be out of date.', ar: 'أنت غير متصل. قد يكون هذا قديمًا.' },
  'feed.unreachable': { en: 'We could not reach {app}', ar: 'تعذر الاتصال بـ {app}' },
  'feed.unreachableHint': { en: 'Check your connection and try again.', ar: 'تحقق من اتصالك وحاول مرة أخرى.' },
  'feed.nothing': { en: 'Nothing here yet', ar: 'لا شيء هنا بعد' },
  'feed.nothingHint': { en: 'New places, events and updates will appear here.', ar: 'ستظهر هنا الأماكن والفعاليات والتحديثات الجديدة.' },
  'feed.truncated': { en: 'There are more. Choose an area or add a word to see them.', ar: 'هناك المزيد. اختر منطقة أو أضف كلمة لعرضه.' },

  // Location
  'location.use': { en: 'Use my location', ar: 'استخدم موقعي' },
  'location.denied': { en: 'Location is off for {app}. You can still choose an area.', ar: 'الموقع غير مفعّل في {app}. يمكنك اختيار منطقة بدلًا من ذلك.' },
  'location.unavailable': { en: 'We could not find your position. Choose an area instead.', ar: 'تعذر تحديد موقعك. اختر منطقة بدلًا من ذلك.' },
  'location.outside': { en: 'You seem to be outside Qatar. Choose an area to explore.', ar: 'يبدو أنك خارج قطر. اختر منطقة لاستكشافها.' },

  // A place, an event, an update
  'item.gone': { en: 'This is not available', ar: 'هذا غير متاح' },
  'item.goneHint': { en: 'It may have been removed, or the link is wrong.', ar: 'ربما تمت إزالته أو أن الرابط غير صحيح.' },
  'item.goneAction': { en: 'Back to Explore', ar: 'العودة إلى الاستكشاف' },
  'item.save': { en: 'Save', ar: 'حفظ' },
  'item.unsave': { en: 'Remove from saved', ar: 'إزالة من المحفوظات' },
  'item.unsaved': { en: 'Removed from saved.', ar: 'تمت الإزالة من المحفوظات.' },
  'item.directions': { en: 'Directions', ar: 'الاتجاهات' },
  'item.share': { en: 'Share', ar: 'مشاركة' },
  'item.linkCopied': { en: 'Link copied.', ar: 'تم نسخ الرابط.' },
  'item.website': { en: 'Open website', ar: 'فتح الموقع الإلكتروني' },
  'place.checked': { en: 'Details checked by {app} on {date}', ar: 'تم التحقق من التفاصيل بواسطة {app} في {date}' },
  'place.where': { en: 'Where it is', ar: 'أين يقع' },
  'place.latest': { en: 'Latest from here', ar: 'آخر الأخبار من هنا' },
  'place.addYours': { en: 'Add yours', ar: 'أضف خبرك' },
  'place.shareFrom': { en: 'Share an update from here', ar: 'شارك تحديثًا من هنا' },
  'place.noNews': { en: 'Nobody has shared anything here lately. Been there?', ar: 'لم يشارك أحد شيئًا من هنا مؤخرًا. هل زرت المكان؟' },
  'place.report': { en: 'Something wrong here? Report it', ar: 'هل من خطأ هنا؟ أبلغنا' },
  'event.cancelled': { en: 'This event was cancelled.', ar: 'تم إلغاء هذه الفعالية.' },
  'event.moved': { en: 'The time or place changed on {date}.', ar: 'تغيّر الموعد أو المكان في {date}.' },
  'event.over': { en: 'This event is over.', ar: 'انتهت هذه الفعالية.' },
  'event.qatarTime': { en: '{date}, Qatar time', ar: '{date}، بتوقيت قطر' },
  'event.others': { en: 'See what else is on', ar: 'شاهد فعاليات أخرى' },
  'event.sponsored': { en: 'Sponsored', ar: 'ممول' },
  'event.organizer': { en: 'Organizer', ar: 'المنظم' },
  'event.verified': { en: 'Verified organizer', ar: 'منظم موثّق' },
  'update.report': { en: 'Report or block', ar: 'إبلاغ أو حظر' },
  'update.edited': { en: 'Edited {time}', ar: 'عُدّل {time}' },
  'update.edit': { en: 'Edit', ar: 'تعديل' },
  'update.delete': { en: 'Delete', ar: 'حذف' },
  'update.deleteTitle': { en: 'Delete this update?', ar: 'هل تريد حذف هذا التحديث؟' },
  'update.deleteBody': { en: 'People will no longer see it, or the comments under it.', ar: 'لن يراه الآخرون بعد ذلك، ولا التعليقات عليه.' },
  'update.deleted': { en: 'Deleted.', ar: 'تم الحذف.' },
  'update.like': { en: 'Like', ar: 'إعجاب' },
  'update.unlike': { en: 'Remove like', ar: 'إلغاء الإعجاب' },

  // Comments
  'comments.none': { en: 'No comments yet', ar: 'لا توجد تعليقات بعد' },
  'comments.write': { en: 'Write a comment', ar: 'اكتب تعليقًا' },
  'comments.send': { en: 'Send', ar: 'إرسال' },
  'comments.delete': { en: 'Delete comment', ar: 'حذف التعليق' },
  'comments.report': { en: 'Report comment', ar: 'الإبلاغ عن التعليق' },
  'comments.signIn': { en: 'Sign in to like and comment', ar: 'سجّل الدخول للإعجاب والتعليق' },

  // Report
  'report.title': { en: 'What is wrong?', ar: 'ما المشكلة؟' },
  'report.note': { en: 'Add details (optional)', ar: 'أضف تفاصيل (اختياري)' },
  'report.send': { en: 'Send report', ar: 'إرسال البلاغ' },
  'report.sent': { en: 'Thank you. Our team will look at it, and you will hear from us in your notifications.', ar: 'شكرًا لك. سيراجعه فريقنا وسيصلك الرد في الإشعارات.' },
  'report.block': { en: 'Block this person', ar: 'حظر هذا الشخص' },
  'report.blocked': { en: 'Blocked. You will not see their updates or comments.', ar: 'تم الحظر. لن ترى تحديثاته أو تعليقاته.' },
  'report.reason.spam': { en: 'Spam', ar: 'محتوى مزعج' },
  'report.reason.misleading': { en: 'Wrong or misleading', ar: 'خاطئ أو مضلل' },
  'report.reason.offensive': { en: 'Offensive', ar: 'مسيء' },
  'report.reason.privacy': { en: 'Shows someone who did not agree', ar: 'يُظهر شخصًا لم يوافق' },
  'report.reason.unsafe': { en: 'Unsafe', ar: 'غير آمن' },
  'report.reason.closed': { en: 'It has closed for good', ar: 'أُغلق نهائيًا' },
  'report.reason.wrong_spot': { en: 'It is somewhere else on the map', ar: 'موقعه على الخريطة خاطئ' },
  'report.reason.not_happening': { en: 'It is not happening', ar: 'لن تُقام' },
  'report.reason.appeal': { en: 'Asks for a second look', ar: 'طلب مراجعة ثانية' },
  'report.reason.other': { en: 'Something else', ar: 'سبب آخر' },

  // Posting
  'post.title': { en: 'What did you find?', ar: 'ماذا وجدت؟' },
  'post.heading': { en: 'Title', ar: 'العنوان' },
  'post.headingExample': { en: 'Window table is free', ar: 'الطاولة بجانب النافذة متاحة' },
  'post.words': { en: 'What should people know?', ar: 'ماذا ينبغي أن يعرف الناس؟' },
  'post.count': { en: '{count} of {limit}', ar: '{count} من {limit}' },
  'post.where': { en: 'Where is this?', ar: 'أين هذا؟' },
  'post.whereExample': { en: 'A place or an area', ar: 'مكان أو منطقة' },
  'post.nearby': { en: 'Use the area I am in', ar: 'استخدم المنطقة التي أنا فيها' },
  'post.chooseArea': { en: 'Choose an area', ar: 'اختر منطقة' },
  'post.kind': { en: 'What kind of update?', ar: 'ما نوع التحديث؟' },
  'post.publish': { en: 'Publish', ar: 'نشر' },
  'post.placeUnknown': { en: 'We do not know “{place}” yet. Pick the closest area.', ar: 'لا نعرف «{place}» بعد. اختر أقرب منطقة.' },
  'post.placeNeeded': { en: 'Choose where this is.', ar: 'اختر المكان.' },
  'post.whichPart': { en: '{place} is large. Which part of it?', ar: '{place} كبيرة. في أي جزء منها؟' },
  'post.publicPlace': { en: 'People will see {place}. Your exact position is never shared.', ar: 'سيظهر للناس: {place}. لا نشارك موقعك الدقيق أبدًا.' },
  'post.nearestArea': { en: 'Set to {place}, the area you are in. Your exact position is never shared.', ar: 'تم اختيار {place}، المنطقة التي أنت فيها. لا نشارك موقعك الدقيق أبدًا.' },
  'post.needsWords': { en: 'Add a title and a few words about it.', ar: 'أضف عنوانًا وبضع كلمات عنه.' },
  'post.signIn': { en: 'Sign in to share an update', ar: 'سجّل الدخول لمشاركة تحديث' },
  'post.signInHint': { en: 'Two lines are enough: what you saw, and where.', ar: 'سطران يكفيان: ماذا رأيت، وأين.' },
  'post.draftKept': { en: 'Not published yet. Your draft is saved on this device.', ar: 'لم يُنشر بعد. تم حفظ المسودة على هذا الجهاز.' },
  'post.draftRestored': { en: 'We brought back your unfinished draft.', ar: 'استعدنا مسودتك غير المكتملة.' },
  'post.draftWithoutPhoto': { en: 'We brought back your unfinished draft. Please add the photo again.', ar: 'استعدنا مسودتك غير المكتملة. أضف الصورة مرة أخرى.' },
  'post.done': { en: 'Your update is out', ar: 'تم نشر تحديثك' },
  'post.doneHint': { en: 'People near {place} can see it now. It stays fresh for a day.', ar: 'يمكن لمن هم بالقرب من {place} رؤيته الآن. يبقى جديدًا ليوم واحد.' },
  'post.see': { en: 'See your update', ar: 'شاهد تحديثك' },
  'post.another': { en: 'Share another', ar: 'شارك تحديثًا آخر' },

  // Photos
  'photo.take': { en: 'Take a photo', ar: 'التقط صورة' },
  'photo.add': { en: 'Add a photo', ar: 'أضف صورة' },
  'photo.remove': { en: 'Remove the photo', ar: 'إزالة الصورة' },
  'photo.yours': { en: 'Your photo', ar: 'صورتك' },
  'photo.label': { en: 'Photo with this update', ar: 'صورة مع هذا التحديث' },
  'photo.promise': {
    en: 'Show the place, not people who have not agreed. We remove the location and time stored inside the photo.',
    ar: 'صوّر المكان، لا أشخاصًا لم يوافقوا. نزيل الموقع والوقت المحفوظين داخل الصورة.',
  },
  'photo.cannotOpen': { en: 'We could not open that photo. Try another one.', ar: 'تعذّر فتح هذه الصورة. جرّب صورة أخرى.' },
  'photo.noCamera': { en: 'The camera is not available. Allow it in the settings of your phone, or add a photo you already have.', ar: 'الكاميرا غير متاحة. اسمح بها من إعدادات هاتفك، أو أضف صورة لديك.' },

  // Account setup
  'setup.verifyTitle': { en: 'Confirm your email to contribute', ar: 'أكّد بريدك الإلكتروني للمشاركة' },
  'setup.verifyBody': { en: 'We sent a link to {email}. Open it, then come back.', ar: 'أرسلنا رابطًا إلى {email}. افتحه ثم عد إلى هنا.' },
  'setup.verifyDone': { en: 'I opened the link', ar: 'فتحت الرابط' },
  'setup.verifyResend': { en: 'Send it again', ar: 'إرسال مرة أخرى' },
  'setup.verifySent': { en: 'Sent. Check your inbox and spam folder.', ar: 'تم الإرسال. تحقق من بريدك الوارد ومجلد الرسائل غير المرغوب فيها.' },
  'setup.verifyStill': { en: 'Not confirmed yet. Check your inbox and spam folder.', ar: 'لم يتم التأكيد بعد. تحقق من بريدك الوارد ومجلد الرسائل غير المرغوب فيها.' },
  'setup.termsTitle': { en: 'Before you contribute', ar: 'قبل أن تشارك' },
  'setup.termsBody': { en: 'Be kind, be accurate, and only post what you may share. We remove abusive content and suspend accounts that post it.', ar: 'كن لطيفًا ودقيقًا، وانشر فقط ما يحق لك مشاركته. نزيل المحتوى المسيء ونوقف الحسابات التي تنشره.' },
  'setup.termsAccept': { en: 'I agree to the terms', ar: 'أوافق على الشروط' },
  'setup.termsRead': { en: 'Read the terms', ar: 'اقرأ الشروط' },
  'setup.retryTitle': { en: 'Your account is not ready', ar: 'حسابك ليس جاهزًا بعد' },
  'setup.retryBody': { en: 'You are signed in, but we could not finish setting up your account.', ar: 'تم تسجيل دخولك، لكن تعذر إكمال إعداد حسابك.' },

  // Profile
  'profile.saved': { en: 'Saved', ar: 'المحفوظات' },
  'profile.savedNone': { en: 'Nothing saved yet', ar: 'لا توجد محفوظات بعد' },
  'profile.savedNoneHint': { en: 'Save a place and it waits for you here, on every device you sign in to.', ar: 'احفظ مكانًا وستجده هنا على كل جهاز تسجّل الدخول منه.' },
  'profile.find': { en: 'Find somewhere good', ar: 'اعثر على مكان جميل' },
  'profile.guest': { en: 'Keep the good ones', ar: 'احتفظ بما يعجبك' },
  'profile.guestHint': { en: 'Sign in to save places, share updates and hear when someone replies.', ar: 'سجّل الدخول لحفظ الأماكن ومشاركة التحديثات ومعرفة من يرد عليك.' },
  'inbox.title': { en: 'Notifications', ar: 'الإشعارات' },
  'inbox.none': { en: 'Nothing new. Replies, changes to events you saved and answers from our team show up here.', ar: 'لا جديد. تظهر هنا الردود وتغييرات الفعاليات التي حفظتها وأجوبة فريقنا.' },
  'inbox.comment': { en: '{name} commented on “{title}”.', ar: 'علّق {name} على «{title}».' },
  'inbox.like': { en: '{name} liked “{title}”.', ar: 'أعجب {name} بـ«{title}».' },
  'inbox.new': { en: 'New', ar: 'جديد' },
  'inbox.hidden.post': { en: 'We hid your update “{title}”. See why.', ar: 'أخفينا تحديثك «{title}». اعرف السبب.' },
  'inbox.hidden.comment': { en: 'We hid your comment “{title}”. See why.', ar: 'أخفينا تعليقك «{title}». اعرف السبب.' },
  'inbox.hidden.event': { en: 'We hid your event “{title}”. See why.', ar: 'أخفينا فعاليتك «{title}». اعرف السبب.' },
  'inbox.restored': { en: 'Everyone can see “{title}” again.', ar: 'يمكن للجميع رؤية «{title}» من جديد.' },
  'inbox.suspended': { en: 'Your account is suspended. See why.', ar: 'تم إيقاف حسابك. اعرف السبب.' },
  'inbox.unsuspended': { en: 'Your account works again.', ar: 'عاد حسابك للعمل.' },
  'inbox.answer.action_taken': { en: 'Thank you for reporting “{title}”. We took it down.', ar: 'شكرًا لإبلاغك عن «{title}». لم يعد ظاهرًا.' },
  'inbox.answer.corrected': { en: 'Thank you for reporting “{title}”. We corrected it.', ar: 'شكرًا لإبلاغك عن «{title}». تم تصحيحه.' },
  'inbox.answer.dismissed': { en: 'We looked at “{title}”, which you reported, and left it as it is.', ar: 'راجعنا «{title}» الذي أبلغت عنه، وتركناه كما هو.' },
  'inbox.answerPerson.action_taken': { en: 'Thank you for reporting {title}. We took action.', ar: 'شكرًا لإبلاغك عن {title}. اتخذنا إجراءً.' },
  'inbox.answerPerson.dismissed': { en: 'We looked into {title}, whom you reported, and found nothing against our rules.', ar: 'راجعنا حساب {title} الذي أبلغت عنه، ولم نجد ما يخالف قواعدنا.' },
  'inbox.secondLook': { en: 'We looked at “{title}” again. It stays hidden.', ar: 'راجعنا «{title}» مرة أخرى. سيبقى مخفيًا.' },
  'inbox.secondLookPerson': { en: 'We looked at your account again. It stays suspended.', ar: 'راجعنا حسابك مرة أخرى. سيبقى موقوفًا.' },
  'inbox.eventChanged': { en: '“{title}” has a new time or place: {when}, {where}.', ar: 'تغيّر موعد أو مكان «{title}»: {when}، {where}.' },
  'inbox.eventCancelled': { en: '“{title}” was cancelled.', ar: 'تم إلغاء «{title}».' },

  // What someone reads when staff hid something of theirs, or suspended their account
  'decision.hiddenTitle': { en: 'Why we hid it', ar: 'لماذا أخفيناه' },
  'decision.suspendedTitle': { en: 'Why your account is suspended', ar: 'لماذا أوقفنا حسابك' },
  'decision.rule': { en: 'Someone on our team looked at it and decided that it breaks this rule:', ar: 'راجعه أحد أعضاء فريقنا ورأى أنه يخالف هذه القاعدة:' },
  'decision.stillReads': { en: 'You can still look around. Sharing, commenting and liking are paused.', ar: 'ما زال بإمكانك التصفح. النشر والتعليق والإعجاب متوقفة.' },
  'decision.ask': { en: 'Do you see it differently? Tell us why, and we will look again. You can ask once.', ar: 'هل ترى الأمر بشكل مختلف؟ أخبرنا بالسبب وسنراجعه مرة أخرى. يمكنك الطلب مرة واحدة.' },
  'decision.note': { en: 'Why should we change it?', ar: 'لماذا ينبغي أن نغيّر القرار؟' },
  'decision.send': { en: 'Ask for a second look', ar: 'اطلب مراجعة ثانية' },
  'decision.asked': { en: 'You asked for a second look on {date}. The answer comes to your notifications.', ar: 'طلبت مراجعة ثانية في {date}. سيصلك الرد في الإشعارات.' },
  'rule.spam': { en: 'No advertising, and not the same thing again and again.', ar: 'لا للإعلانات ولا لتكرار الشيء نفسه.' },
  'rule.misleading': { en: 'Only share what is true.', ar: 'لا تنشر إلا ما هو صحيح.' },
  'rule.offensive': { en: 'Nothing that insults people or is not decent.', ar: 'لا لما يسيء إلى الناس أو يخدش الحياء.' },
  'rule.privacy': { en: 'Do not show or name people who did not agree.', ar: 'لا تُظهر أشخاصًا ولا تذكر أسماءهم دون موافقتهم.' },
  'rule.unsafe': { en: 'Nothing that could get someone hurt.', ar: 'لا لما قد يعرّض أحدًا للأذى.' },
  'leaderboard.title': { en: 'Most helpful', ar: 'الأكثر إفادة' },

  // Settings
  'settings.title': { en: 'Account and privacy', ar: 'الحساب والخصوصية' },
  'settings.language': { en: 'Language', ar: 'اللغة' },
  'settings.details': { en: 'Your details', ar: 'بياناتك' },
  'settings.detailsHint': { en: 'Your name and a few words about you', ar: 'اسمك ونبذة عنك' },
  'settings.name': { en: 'Name other people will see', ar: 'الاسم الذي سيراه الآخرون' },
  'settings.bio': { en: 'A few words about you', ar: 'نبذة عنك' },
  'settings.hideName': { en: 'Hide my name', ar: 'إخفاء اسمي' },
  'settings.hideNameHint': { en: 'Updates and comments show “{app} member”.', ar: 'يظهر «عضو في {app}» على تحديثاتك وتعليقاتك.' },
  'settings.leaderboard': { en: 'Show me on the leaderboard', ar: 'إظهاري في لوحة المتصدرين' },
  'settings.blocked': { en: 'Blocked people', ar: 'الأشخاص المحظورون' },
  'settings.blockedNone': { en: 'You have not blocked anyone.', ar: 'لم تحظر أحدًا.' },
  'settings.unblock': { en: 'Unblock', ar: 'إلغاء الحظر' },
  'settings.unblockName': { en: 'Unblock {name}', ar: 'إلغاء حظر {name}' },
  'settings.export': { en: 'Download my data', ar: 'تنزيل بياناتي' },
  'settings.exportHint': { en: 'Everything {app} holds about you, as one file.', ar: 'كل ما نحتفظ به عنك في ملف واحد.' },
  'settings.how': { en: 'How {app} works', ar: 'كيف يعمل تطبيق {app}' },
  'settings.help': { en: 'Help and terms', ar: 'المساعدة والشروط' },
  'settings.support': { en: 'Contact support', ar: 'تواصل مع الدعم' },
  'help.writeTo': { en: 'Write to {email}', ar: 'اكتب إلى {email}' },
  'settings.terms': { en: 'Terms', ar: 'الشروط' },
  'settings.privacy': { en: 'Privacy policy', ar: 'سياسة الخصوصية' },
  'settings.credits': { en: 'Map data © OpenStreetMap contributors. Typefaces: Kufam and IBM Plex Sans Arabic.', ar: 'بيانات الخريطة © المساهمون في OpenStreetMap. الخطوط: Kufam وIBM Plex Sans Arabic.' },
  'settings.signOut': { en: 'Sign out', ar: 'تسجيل الخروج' },
  'settings.delete': { en: 'Delete my account', ar: 'حذف حسابي' },
  'settings.deleteWarning': { en: 'This removes your account, updates, comments, likes and saved places. It cannot be undone.', ar: 'سيؤدي هذا إلى حذف حسابك وتحديثاتك وتعليقاتك وإعجاباتك وأماكنك المحفوظة. لا يمكن التراجع عنه.' },
  'settings.deletePassword': { en: 'Enter your password to confirm', ar: 'أدخل كلمة المرور للتأكيد' },
  'settings.deleteStarted': { en: 'Your account is being deleted. You have been signed out.', ar: 'جارٍ حذف حسابك. تم تسجيل خروجك.' },
  'settings.keep': { en: 'Keep my account', ar: 'الاحتفاظ بحسابي' },
  'settings.version': { en: 'Version {version}', ar: 'الإصدار {version}' },

  // Sign in
  'auth.signIn': { en: 'Sign in', ar: 'تسجيل الدخول' },
  'auth.create': { en: 'Create an account', ar: 'إنشاء حساب' },
  'auth.welcome': { en: 'Welcome back', ar: 'مرحبًا بعودتك' },
  'auth.haveOne': { en: 'I already have one', ar: 'لدي حساب بالفعل' },
  'auth.lookAround': { en: 'Look around first', ar: 'تصفّح أولًا' },
  'auth.email': { en: 'Email', ar: 'البريد الإلكتروني' },
  'auth.password': { en: 'Password', ar: 'كلمة المرور' },
  'auth.passwordHint': { en: 'At least 8 characters.', ar: '8 أحرف على الأقل.' },
  'auth.showPassword': { en: 'Show password', ar: 'إظهار كلمة المرور' },
  'auth.hidePassword': { en: 'Hide password', ar: 'إخفاء كلمة المرور' },
  'auth.agree': { en: 'I agree to the {terms} and the {privacy}.', ar: 'أوافق على {terms} و{privacy}.' },
  'auth.agreeTerms': { en: 'terms', ar: 'الشروط' },
  'auth.agreePrivacy': { en: 'privacy policy', ar: 'سياسة الخصوصية' },
  'auth.agreeFirst': { en: 'Tick the box to agree to the terms first.', ar: 'ضع علامة في المربع للموافقة على الشروط أولًا.' },
  'auth.fillAll': { en: 'Fill in every field.', ar: 'املأ كل الحقول.' },
  'auth.forgot': { en: 'Forgot your password?', ar: 'نسيت كلمة المرور؟' },
  'auth.resetSent': { en: 'If that email has an account, a reset link is on its way.', ar: 'إذا كان لهذا البريد حساب، فسيصلك رابط إعادة التعيين.' },
  'auth.resetNeedsEmail': { en: 'Enter your email above first.', ar: 'أدخل بريدك الإلكتروني أعلاه أولًا.' },
  'auth.wrongPassword': { en: 'That email and password do not match.', ar: 'البريد الإلكتروني وكلمة المرور غير متطابقين.' },
  'auth.emailInUse': { en: 'That email already has an account. Sign in instead.', ar: 'هذا البريد مسجل بالفعل. سجّل الدخول بدلًا من ذلك.' },
  'auth.weakPassword': { en: 'Choose a longer password, at least 8 characters.', ar: 'اختر كلمة مرور أطول، 8 أحرف على الأقل.' },
  'auth.badEmail': { en: 'Check the email address.', ar: 'تحقق من عنوان البريد الإلكتروني.' },
  'auth.tooMany': { en: 'Too many attempts. Wait a few minutes.', ar: 'محاولات كثيرة. انتظر بضع دقائق.' },

  // A version that is too old
  'outdated.title': { en: 'A newer {app} is ready', ar: 'يتوفر إصدار أحدث من {app}' },
  'outdated.body': { en: 'This version no longer works. Updating takes a moment, and nothing of yours is lost.', ar: 'لم يعد هذا الإصدار يعمل. التحديث لا يستغرق سوى لحظات، ولن تفقد شيئًا.' },
  'outdated.update': { en: 'Update', ar: 'تحديث' },

  // How it works. What it says has to be true: docs/HOW_WE_WORK.md lists the code behind each sentence.
  'how.sources': { en: 'Where it all comes from', ar: 'من أين يأتي كل هذا' },
  'how.sourcesBody': {
    en: 'Our team adds the places. Members share the updates. Organizers whose accounts we set up add the events.',
    ar: 'يضيف فريقنا الأماكن، ويشارك الأعضاء التحديثات، ويضيف الفعاليات منظمون فتحنا لهم حساباتهم.',
  },
  'how.checked': { en: 'What “checked” means', ar: 'ماذا يعني «تم التحقق»' },
  'how.checkedBody': {
    en: 'Someone on our team compared the details with a source, on the day written there. Things change after that. If something is wrong, tell us from its page.',
    ar: 'قارن أحد أعضاء فريقنا التفاصيل بمصدر في التاريخ المكتوب. قد تتغير الأمور بعد ذلك. إن وجدت خطأ فأخبرنا من الصفحة نفسها.',
  },
  'how.order': { en: 'What comes first', ar: 'ما الذي يظهر أولًا' },
  'how.orderBody': {
    en: 'Every card earns points, counted on your own device. The most points come first, but cards from the same place are spread out. What is sponsored always says so and is at most one card in {spacing}.',
    ar: 'تحصل كل بطاقة على نقاط تُحسب على جهازك، والأعلى يظهر أولًا، مع المباعدة بين بطاقات المكان الواحد. كل ما هو ممول مكتوب عليه ذلك، ولا يزيد على بطاقة من كل {spacing}.',
  },
  'how.upTo': { en: 'up to {points}', ar: 'حتى {points}' },
  'how.points.name': { en: 'It has all the words you typed', ar: 'فيها كل الكلمات التي كتبتها' },
  'how.points.time': { en: 'It is on now, or was just shared', ar: 'تجري الآن أو نُشرت للتو' },
  'how.points.near': { en: 'It is close, if you share your position', ar: 'قريبة منك، إن شاركت موقعك' },
  'how.points.kind': { en: 'It is the kind you asked for', ar: 'من النوع الذي طلبته' },
  'how.points.sponsored': { en: 'Someone paid for it', ar: 'دفع أحدهم مقابلها' },
  'how.points.talk': { en: 'People like it and talk about it', ar: 'تعجب الناس ويتحدثون عنها' },
  'how.points.checked': { en: 'We checked it, or know who runs it', ar: 'تحققنا منها أو نعرف من ينظمها' },
  'how.points.saved': { en: 'You saved it', ar: 'حفظتها أنت' },
  'how.points.photo': { en: 'It has a photo', ar: 'فيها صورة' },
  'how.rules': { en: 'What nobody may share', ar: 'ما لا يجوز نشره' },
  'how.reports': { en: 'When something is wrong', ar: 'عندما يكون هناك خطأ' },
  'how.reportsBody': {
    en: 'People look at every report, not a machine. We hide what breaks a rule, correct what is wrong and leave the rest. Whoever wrote it learns which rule it was and can ask for a second look. Whoever reported it hears how it ended.',
    ar: 'ينظر أشخاص في كل بلاغ، لا آلة. نخفي ما يخالف القواعد ونصحح الخطأ ونترك الباقي. يعرف صاحب المحتوى القاعدة التي خالفها ويمكنه طلب مراجعة ثانية، ويعرف من أبلغ كيف انتهى الأمر.',
  },
  'how.lastDays': { en: 'The last {days} days', ar: 'آخر {days} يومًا' },
  'how.received': { en: 'Reports', ar: 'البلاغات' },
  'how.withinDay': { en: 'Answered within a day', ar: 'أُجيب عنها خلال يوم' },
  'how.answered': { en: 'Answered in all', ar: 'أُجيب عنها إجمالًا' },
  'how.hidden': { en: 'Taken down', ar: 'أُزيل محتواها' },
  'how.corrected': { en: 'Corrected', ar: 'صُحّح محتواها' },
  'how.kept': { en: 'Left as they were', ar: 'تُرك محتواها كما هو' },
  'how.secondLooks': { en: 'Second looks people asked for', ar: 'المراجعات الثانية المطلوبة' },
  'how.changed': { en: 'Where we changed our mind', ar: 'غيّرنا فيها قرارنا' },
  'how.counting': { en: 'What we count', ar: 'ما الذي نعدّه' },
  'how.countingBody': {
    en: 'How many visits there are and whether they found something. Never who it was, where they were or what they typed. When a search finds nothing, we count which general kind it was, such as “hotel”, from a fixed list.',
    ar: 'عدد الزيارات وهل وجدت شيئًا. لا نعدّ أبدًا من كان الزائر أو أين كان أو ماذا كتب. وعندما لا يجد البحث شيئًا، نعدّ النوع العام فقط، مثل «فندق»، من قائمة ثابتة.',
  },
  'how.tellUs': { en: 'Tell us what we got wrong', ar: 'أخبرنا بما أخطأنا فيه' },

  // Organizer
  'organizer.slots': { en: '{used} of {limit} promoted events in use', ar: '{used} من {limit} فعاليات مروّجة مستخدمة' },
  'organizer.yourEvents': { en: 'Your events', ar: 'فعالياتك' },
  'organizer.noEvents': { en: 'No upcoming events.', ar: 'لا توجد فعاليات قادمة.' },
  'organizer.new': { en: 'New event', ar: 'فعالية جديدة' },
  'organizer.edit': { en: 'Edit event', ar: 'تعديل الفعالية' },
  'organizer.titleEn': { en: 'Title in English', ar: 'العنوان بالإنجليزية' },
  'organizer.titleAr': { en: 'Title in Arabic', ar: 'العنوان بالعربية' },
  'organizer.wordsEn': { en: 'What to expect, in English', ar: 'ماذا سيجد الناس، بالإنجليزية' },
  'organizer.wordsAr': { en: 'What to expect, in Arabic', ar: 'ماذا سيجد الناس، بالعربية' },
  'organizer.oneLanguage': { en: 'One language is enough. With both, everyone reads it.', ar: 'لغة واحدة تكفي. ومع اللغتين يقرؤها الجميع.' },
  'organizer.where': { en: 'Where?', ar: 'أين؟' },
  'organizer.day': { en: 'Which day?', ar: 'في أي يوم؟' },
  'organizer.lastDay': { en: 'Until which day?', ar: 'حتى أي يوم؟' },
  'organizer.severalDays': { en: 'It runs for several days', ar: 'تستمر عدة أيام' },
  'organizer.oneDay': { en: 'It is on one day', ar: 'في يوم واحد' },
  'organizer.starts': { en: 'Starts', ar: 'البداية' },
  'organizer.ends': { en: 'Ends', ar: 'النهاية' },
  'organizer.badTimes': { en: 'Check the start and end.', ar: 'تحقق من البداية والنهاية.' },
  'organizer.needsWords': { en: 'Add a title and what to expect, in the same language.', ar: 'أضف عنوانًا ووصفًا باللغة نفسها.' },
  'organizer.link': { en: 'Website (optional)', ar: 'الموقع الإلكتروني (اختياري)' },
  'organizer.promote': { en: 'Promote it', ar: 'الترويج لها' },
  'organizer.promoteHint': { en: 'Shown higher and marked “Sponsored”. Takes one of your promoted events.', ar: 'تظهر أعلى وعليها كلمة «ممول». تستخدم واحدة من فعالياتك المروّجة.' },
  'organizer.publish': { en: 'Publish event', ar: 'نشر الفعالية' },
  'organizer.published': { en: 'Your event is out.', ar: 'تم نشر فعاليتك.' },
  'organizer.cancel': { en: 'Cancel event', ar: 'إلغاء الفعالية' },
  'organizer.cancelTitle': { en: 'Cancel “{title}”?', ar: 'هل تريد إلغاء «{title}»؟' },
  'organizer.cancelBody': { en: 'People who saved it will see that it was cancelled.', ar: 'سيظهر الإلغاء لمن حفظها.' },
  'organizer.keep': { en: 'Keep it', ar: 'الإبقاء عليها' },

  // Staff
  'staff.title': { en: 'Staff', ar: 'فريق الإشراف' },
  'staff.none': { en: 'Nothing to review', ar: 'لا يوجد ما يحتاج إلى مراجعة' },
  'staff.order': { en: 'Urgent reports come first.', ar: 'تظهر البلاغات العاجلة أولًا.' },
  'staff.target.post': { en: 'Update', ar: 'تحديث' },
  'staff.target.comment': { en: 'Comment', ar: 'تعليق' },
  'staff.target.event': { en: 'Event', ar: 'فعالية' },
  'staff.target.place': { en: 'Place', ar: 'مكان' },
  'staff.target.user': { en: 'Person', ar: 'شخص' },
  'staff.authorSaid': { en: 'Whoever wrote it says: “{note}”', ar: 'يقول صاحب المحتوى: «{note}»' },
  'staff.said': { en: 'Someone wrote: “{note}”', ar: 'كتب أحدهم: «{note}»' },
  'staff.rule': { en: 'Which rule does it break? Whoever wrote it is told.', ar: 'أي قاعدة يخالف؟ سيُبلَّغ بها صاحب المحتوى.' },
  'staff.reason': { en: 'Why? Only our team sees this.', ar: 'السبب؟ لا يراه إلا فريقنا.' },
  'staff.hide': { en: 'Hide this', ar: 'إخفاء' },
  'staff.correct': { en: 'It is corrected', ar: 'تم التصحيح' },
  'staff.dismiss': { en: 'Leave it as it is', ar: 'إبقاؤه كما هو' },
  'staff.suspend': { en: 'Suspend person', ar: 'إيقاف الشخص' },
  'staff.view': { en: 'View it', ar: 'عرض المحتوى' },
  'staff.putBack': { en: 'Put it back', ar: 'إعادة إظهاره' },
  'staff.reinstate': { en: 'Lift the suspension', ar: 'إلغاء الإيقاف' },
  'staff.keepHidden': { en: 'Keep it hidden', ar: 'إبقاؤه مخفيًا' },
  'staff.keepSuspended': { en: 'Keep it suspended', ar: 'إبقاء الإيقاف' },
  'staff.decidedBefore': { en: '{name} decided this. The rule: {rule} The reason: {reason}', ar: 'قرر ذلك {name}. القاعدة: {rule} السبب: {reason}' },
  'staff.yourOwn': { en: 'This was your own decision. If you can, let someone else look at it.', ar: 'هذا قرارك أنت. إن أمكن، دع شخصًا آخر يراجعه.' },
  'staff.decisions': { en: 'What we decided', ar: 'قراراتنا' },
  'staff.decisionsHint': { en: 'Everything our team did, with the reason. A mistake can be undone.', ar: 'كل ما قام به فريقنا مع السبب. يمكن التراجع عن الخطأ.' },
  'staff.did.hide': { en: 'Hidden', ar: 'تم الإخفاء' },
  'staff.did.correct': { en: 'Corrected', ar: 'تم التصحيح' },
  'staff.did.restore': { en: 'Put back', ar: 'أُعيد إظهاره' },
  'staff.did.dismiss': { en: 'Left as it is', ar: 'تُرك كما هو' },
  'staff.did.suspend_user': { en: 'Suspended', ar: 'تم الإيقاف' },
  'staff.did.reinstate_user': { en: 'Suspension lifted', ar: 'أُلغي الإيقاف' },
  'staff.did.set_role': { en: 'Role changed', ar: 'تغيّر الدور' },
  'staff.did.set_organization': { en: 'Organization changed', ar: 'تغيّرت بيانات الجهة' },
  'staff.did.set_config': { en: 'Switches changed', ar: 'تغيّرت الإعدادات' },
  'staff.undo': { en: 'Undo', ar: 'تراجع' },
  'staff.undoTitle': { en: 'Undo this?', ar: 'هل تريد التراجع؟' },
  'staff.wordsGone': { en: 'The words were deleted', ar: 'حُذف النص' },
  'staff.more': { en: 'Show more', ar: 'عرض المزيد' },
  'staff.switches': { en: 'Switches', ar: 'التشغيل والإيقاف' },
  'staff.switchesHint': { en: 'Changes reach everyone at once, without a new release.', ar: 'تصل التغييرات إلى الجميع فورًا دون إصدار جديد.' },
  'staff.flag.posting': { en: 'New updates', ar: 'تحديثات جديدة' },
  'staff.flag.comments': { en: 'New comments', ar: 'تعليقات جديدة' },
  'staff.flag.events': { en: 'New events', ar: 'فعاليات جديدة' },
  'staff.flag.photos': { en: 'Photos', ar: 'الصور' },
  'staff.flag.summaries': { en: 'Area summaries', ar: 'ملخصات المناطق' },
  'staff.flag.leaderboard': { en: 'Leaderboard', ar: 'لوحة المتصدرين' },
  'staff.flag.xp': { en: 'Points', ar: 'النقاط' },
  'staff.flag.usage': { en: 'Counting visits', ar: 'عدّ الزيارات' },
  'staff.launchAreas': { en: 'Areas people can choose', ar: 'المناطق المتاحة للاختيار' },
  'staff.oldestRelease': { en: 'Oldest version that still works', ar: 'أقدم إصدار ما زال يعمل' },
  'staff.oldestReleaseHint': { en: 'Such as 1.2.0. Older ones ask people to update. Empty means all of them work.', ar: 'مثل 1.2.0. تطلب الإصدارات الأقدم التحديث. الفراغ يعني أن كل الإصدارات تعمل.' },
  'staff.launchAreasHint': { en: 'None chosen means all of them.', ar: 'عدم الاختيار يعني كل المناطق.' },
  'staff.why': { en: 'Why?', ar: 'لماذا؟' },
  'staff.team': { en: 'Team', ar: 'الفريق' },
  'staff.teamHint': { en: 'Moderators review reports. Admins can also change everything on this page.', ar: 'يراجع المشرفون البلاغات. ويستطيع المديرون أيضًا تغيير كل ما في هذه الصفحة.' },
  'staff.email': { en: 'Email of the account', ar: 'البريد الإلكتروني للحساب' },
  'staff.role': { en: 'Role', ar: 'الدور' },
  'role.user': { en: 'Member', ar: 'عضو' },
  'role.moderator': { en: 'Moderator', ar: 'مشرف' },
  'role.admin': { en: 'Admin', ar: 'مدير' },
  'staff.organization': { en: 'Organization and plan', ar: 'الجهة والخطة' },
  'staff.ownerEmail': { en: 'Email of the owner', ar: 'البريد الإلكتروني للمالك' },
  'staff.organizationName': { en: 'Name people will see', ar: 'الاسم الذي سيظهر للناس' },
  'staff.plan': { en: 'Plan', ar: 'الخطة' },
  'staff.planStatus': { en: 'State of the plan', ar: 'حالة الخطة' },
  'staff.totals': { en: 'Totals', ar: 'الإجماليات' },
  'staff.counted': { en: 'Last counted: {time}', ar: 'آخر عدّ: {time}' },
  'staff.since': { en: '{change} in {days} days', ar: '{change} خلال {days} يومًا' },
  'staff.total.users': { en: 'Accounts', ar: 'الحسابات' },
  'staff.total.organizations': { en: 'Organizations', ar: 'الجهات' },
  'staff.total.posts': { en: 'Updates', ar: 'التحديثات' },
  'staff.total.events': { en: 'Upcoming events', ar: 'الفعاليات القادمة' },
  'staff.total.places': { en: 'Places', ar: 'الأماكن' },
  'staff.total.openReports': { en: 'Open reports', ar: 'البلاغات المفتوحة' },
  'staff.total.comments': { en: 'Comments', ar: 'التعليقات' },
  'staff.total.likes': { en: 'Likes', ar: 'الإعجابات' },

  // Numbers, for staff
  'numbers.title': { en: 'Numbers', ar: 'الأرقام' },
  'numbers.hint': { en: 'The last 14 days. Counted without names, so nobody can be recognised.', ar: 'آخر 14 يومًا. نعدّ دون أسماء، فلا يمكن التعرف على أحد.' },
  'numbers.none': { en: 'No visits yet.', ar: 'لا توجد زيارات بعد.' },
  'numbers.each': { en: 'Visits each day', ar: 'الزيارات في كل يوم' },
  'numbers.led': { en: 'What visits lead to', ar: 'إلى ماذا تؤدي الزيارات' },
  'numbers.results': { en: 'Saw something nearby', ar: 'وجدت شيئًا قريبًا' },
  'numbers.opened': { en: 'Opened one of them', ar: 'فتحت شيئًا منه' },
  'numbers.acted': { en: 'Directions, website or saved', ar: 'اتجاهات أو موقع إلكتروني أو حفظ' },
  'numbers.rates': { en: 'How well it works', ar: 'مدى نجاحه' },
  'numbers.rate.acted': { en: 'Saw something and used it', ar: 'وجدت شيئًا واستفادت منه' },
  'numbers.rate.nothing.en': { en: 'English searches that found nothing', ar: 'بحث بالإنجليزية بلا نتيجة' },
  'numbers.rate.nothing.ar': { en: 'Arabic searches that found nothing', ar: 'بحث بالعربية بلا نتيجة' },
  'numbers.rate.guessed': { en: 'Searches that needed a second try', ar: 'بحث احتاج إلى محاولة ثانية' },
  'numbers.goalMost': { en: 'Goal: {goal} or less.', ar: 'الهدف: {goal} أو أقل.' },
  'numbers.goalLeast': { en: 'Goal: {goal} or more.', ar: 'الهدف: {goal} أو أكثر.' },
  'numbers.missed': { en: 'Misses the goal', ar: 'لا يحقق الهدف' },
  'numbers.wanted': { en: 'Looked for, and we have none', ar: 'بحث الناس عنه وليس لدينا' },
  'want.mall': { en: 'Malls and shops', ar: 'المولات والمحلات' },
  'want.cinema': { en: 'Cinemas', ar: 'السينما' },
  'want.gym': { en: 'Gyms', ar: 'الصالات الرياضية' },
  'want.pool': { en: 'Pools', ar: 'المسابح' },
  'want.hotel': { en: 'Hotels', ar: 'الفنادق' },
  'want.salon': { en: 'Salons and spas', ar: 'الصالونات والسبا' },
  'want.health': { en: 'Clinics and pharmacies', ar: 'العيادات والصيدليات' },
  'want.mosque': { en: 'Mosques', ar: 'المساجد' },
  'want.parking': { en: 'Parking', ar: 'المواقف' },
  'want.school': { en: 'Schools and courses', ar: 'المدارس والدورات' },
  'numbers.rate.slow': { en: 'Waited more than 3 seconds', ar: 'انتظرت أكثر من 3 ثوانٍ' },
  'numbers.rate.crashed': { en: 'Something crashed', ar: 'حدث عطل' },
  'numbers.range': { en: 'Likely between {low} and {high}', ar: 'على الأرجح بين {low} و{high}' },
  'numbers.tooFew': { en: '{count} of {of}. Too few to say.', ar: '{count} من {of}. العدد قليل للحكم.' },
  'numbers.who': { en: 'Arabic {ar}, English {en}. Website {web}, iPhone {ios}, Android {android}.', ar: 'العربية {ar}، الإنجليزية {en}. الموقع {web}، آيفون {ios}، أندرويد {android}.' },
  'numbers.crashes': { en: 'What went wrong', ar: 'الأعطال' },
  'numbers.noCrashes': { en: 'Nothing in the last 30 days.', ar: 'لا شيء خلال آخر 30 يومًا.' },
  'numbers.crash': { en: '{times}. {screen}, {platform}, {release}', ar: '{times}. {screen}، {platform}، {release}' },

  // Landing page
} as const satisfies Record<string, LocalizedText>;

export type CopyKey = keyof typeof COPY;

/** What to say for each refusal. TypeScript fails the build when a reason has no text. */
export const FAILURE_COPY: Record<ApiFailure, LocalizedText> = {
  offline: { en: 'No answer from {app}. Check your connection and try again.', ar: 'لا توجد استجابة من {app}. تحقق من اتصالك وحاول مرة أخرى.' },
  unexpected: { en: 'Something went wrong. Please try again.', ar: 'حدث خطأ ما. حاول مرة أخرى.' },
  sign_in_required: { en: 'Sign in first.', ar: 'سجّل الدخول أولًا.' },
  account_missing: { en: 'Your account is still being set up. Try again in a moment.', ar: 'ما زال إعداد حسابك جاريًا. حاول بعد قليل.' },
  email_unverified: { en: 'Confirm your email address first.', ar: 'أكّد بريدك الإلكتروني أولًا.' },
  terms_required: { en: 'Accept the terms first.', ar: 'وافق على الشروط أولًا.' },
  account_suspended: { en: 'Your account is suspended. Contact support.', ar: 'حسابك موقوف. تواصل مع الدعم.' },
  account_deleting: { en: 'This account is being deleted.', ar: 'جارٍ حذف هذا الحساب.' },
  not_allowed: { en: 'Your account cannot do this.', ar: 'لا يملك حسابك صلاحية لذلك.' },
  invalid_field: { en: 'Check the highlighted field.', ar: 'تحقق من الحقل المحدد.' },
  not_found: { en: 'This is no longer available.', ar: 'لم يعد هذا متاحًا.' },
  blocked: { en: 'You cannot interact with this person.', ar: 'لا يمكنك التفاعل مع هذا الشخص.' },
  rate_limited: { en: 'That is a lot at once. Try again in {minutes} minutes.', ar: 'محاولات كثيرة. حاول بعد {minutes} دقيقة.' },
  request_id_reused: { en: 'This was already sent.', ar: 'تم إرسال هذا بالفعل.' },
  stale_version: { en: 'This changed while you were editing. Open it again.', ar: 'تغيّر هذا أثناء التعديل. افتحه مرة أخرى.' },
  plan_inactive: { en: 'Your plan does not include promoted events right now.', ar: 'لا تتضمن خطتك فعاليات مروّجة حاليًا.' },
  no_event_slots: { en: 'All your promoted event slots are in use. Cancel one or wait for it to end.', ar: 'كل خانات الفعاليات المروّجة مستخدمة. ألغِ واحدة أو انتظر انتهاءها.' },
  event_ended: { en: 'The end time has already passed.', ar: 'وقت الانتهاء قد مضى.' },
  reauth_required: { en: 'Enter your password again to confirm.', ar: 'أدخل كلمة المرور مرة أخرى للتأكيد.' },
  feature_disabled: { en: 'This is paused for now. Try again later.', ar: 'هذه الميزة متوقفة مؤقتًا. حاول لاحقًا.' },
  app_check_failed: { en: 'Update {app} and try again.', ar: 'حدّث تطبيق {app} وحاول مرة أخرى.' },
};

/**
 * Text with a number in it. Arabic changes the noun for 1, 2, 3 to 10 and 11 to 99, so these
 * cannot be one string with a `{count}` in it. Hermes has no Intl.PluralRules, hence `getPlural`.
 */
type Plural = 'one' | 'two' | 'few' | 'many' | 'other';

const COUNT_COPY = {
  comments: {
    en: { one: '1 comment', other: '{count} comments' },
    ar: { one: 'تعليق واحد', two: 'تعليقان', few: '{count} تعليقات', many: '{count} تعليقًا', other: '{count} تعليق' },
  },
  likes: {
    en: { one: '1 like', other: '{count} likes' },
    ar: { one: 'إعجاب واحد', two: 'إعجابان', few: '{count} إعجابات', many: '{count} إعجابًا', other: '{count} إعجاب' },
  },
  results: {
    en: { one: '1 result', other: '{count} results' },
    ar: { one: 'نتيجة واحدة', two: 'نتيجتان', few: '{count} نتائج', many: '{count} نتيجة', other: '{count} نتيجة' },
  },
  people: {
    en: { one: '1 person', other: '{count} people' },
    ar: { one: 'شخص واحد', two: 'شخصان', few: '{count} أشخاص', many: '{count} شخصًا', other: '{count} شخص' },
  },
  /** Follows "من", so the words are in that form. */
  sources: {
    en: { one: '1 public post', other: '{count} public posts' },
    ar: { one: 'منشور عام واحد', two: 'منشورين عامين', few: '{count} منشورات عامة', many: '{count} منشورًا عامًا', other: '{count} منشور عام' },
  },
  points: {
    en: { one: '1 point', other: '{count} points' },
    ar: { one: 'نقطة واحدة', two: 'نقطتان', few: '{count} نقاط', many: '{count} نقطة', other: '{count} نقطة' },
  },
  reports: {
    en: { one: '1 report', other: '{count} reports' },
    ar: { one: 'بلاغ واحد', two: 'بلاغان', few: '{count} بلاغات', many: '{count} بلاغًا', other: '{count} بلاغ' },
  },
  newNotifications: {
    en: { one: 'Notifications, 1 new', other: 'Notifications, {count} new' },
    ar: { one: 'الإشعارات، واحد جديد', two: 'الإشعارات، اثنان جديدان', few: 'الإشعارات، {count} جديدة', many: 'الإشعارات، {count} جديدًا', other: 'الإشعارات، {count} جديد' },
  },
  closedReports: {
    en: { one: 'Done. 1 report closed.', other: 'Done. {count} reports closed.' },
    ar: { one: 'تم. أُغلق بلاغ واحد.', two: 'تم. أُغلق بلاغان.', few: 'تم. أُغلقت {count} بلاغات.', many: 'تم. أُغلق {count} بلاغًا.', other: 'تم. أُغلق {count} بلاغ.' },
  },
  visits: {
    en: { one: '1 visit', other: '{count} visits' },
    ar: { one: 'زيارة واحدة', two: 'زيارتان', few: '{count} زيارات', many: '{count} زيارة', other: '{count} زيارة' },
  },
  times: {
    en: { one: 'Once', other: '{count} times' },
    ar: { one: 'مرة واحدة', two: 'مرتان', few: '{count} مرات', many: '{count} مرة', other: '{count} مرة' },
  },
  minutesAgo: {
    en: { one: '1 min ago', other: '{count} min ago' },
    ar: { one: 'قبل دقيقة', two: 'قبل دقيقتين', few: 'قبل {count} دقائق', many: 'قبل {count} دقيقة', other: 'قبل {count} دقيقة' },
  },
  hoursAgo: {
    en: { one: '1 hr ago', other: '{count} hr ago' },
    ar: { one: 'قبل ساعة', two: 'قبل ساعتين', few: 'قبل {count} ساعات', many: 'قبل {count} ساعة', other: 'قبل {count} ساعة' },
  },
  daysAgo: {
    en: { one: '1 day ago', other: '{count} days ago' },
    ar: { one: 'قبل يوم', two: 'قبل يومين', few: 'قبل {count} أيام', many: 'قبل {count} يومًا', other: 'قبل {count} يوم' },
  },
} as const satisfies Record<string, { en: { one: string; other: string }; ar: Record<Plural, string> }>;

function getPlural(count: number, language: AppLanguage): Plural {
  if (count === 1) {
    return 'one';
  }
  if (language === 'en') {
    return 'other';
  }
  const lastTwo = count % 100;
  return count === 2 ? 'two' : lastTwo >= 3 && lastTwo <= 10 ? 'few' : lastTwo >= 11 ? 'many' : 'other';
}

type CopyParams = Record<string, string | number>;

export function fill(text: string, language: AppLanguage, params: CopyParams = {}): string {
  const values: CopyParams = { app: BRAND.name[language], ...params };
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? isolate(String(values[name]), language) : whole));
}

/** Keeps a title in the other script from pulling the words and quotes around it out of order. */
function isolate(value: string, language: AppLanguage) {
  const direction = getDirection(language);
  return directionOf(value, direction) === direction ? value : `\u2068${value}\u2069`;
}

/** For code that is not a component. Components use `useCopy`. */
export function say(key: CopyKey, language: AppLanguage, params?: CopyParams): string {
  return fill(COPY[key][language], language, params);
}

export function sayCount(key: keyof typeof COUNT_COPY, count: number, language: AppLanguage): string {
  const forms: Partial<Record<Plural, string>> & { other: string } = COUNT_COPY[key][language];
  return fill(forms[getPlural(count, language)] ?? forms.other, language, { count });
}

export function useCopy() {
  const { language } = useLocalization();
  return React.useCallback((key: CopyKey, params?: CopyParams) => say(key, language, params), [language]);
}
