// English, Sinhala, Tamil. Keep clinical report terminology in English.
export function t(en,si,ta){
  return ({si,ta})[document.documentElement.lang] || en;
}
export const text = {
 age:t('Age in years','වයස (අවුරුදු)','வயது (ஆண்டுகள்)'),
 yes:t('Yes','ඔව්','ஆம்'),no:t('No','නැහැ','இல்லை'),unknown:t('Not sure','විශ්වාස නැහැ','தெரியவில்லை'),
 choose:t('Select an answer','පිළිතුර තෝරන්න','பதிலைத் தேர்வு செய்யவும்'),
 back:t('Back','ආපසු','பின்'),next:t('Continue','ඉදිරියට','தொடரவும்'),
 clear:t('Clear answers','පිළිතුරු මකන්න','பதில்களை அழிக்கவும்'),
 edit:t('Edit answers','පිළිතුරු වෙනස් කරන්න','பதில்களை மாற்றவும்'),
 print:t('Print / Save PDF','මුද්‍රණය / PDF','அச்சிடு / PDF'),
 save:t('Save summary locally','සාරාංශය මෙහි සුරකින්න','சுருக்கத்தை இங்கு சேமிக்கவும்'),
 saved:t('Saved in journal','සටහන්වල සුරකින ලදී','சேமிக்கப்பட்டது'),
 answers:t('Your answers','ඔබේ පිළිතුරු','உங்கள் பதில்கள்'),
 heart:t('Heart health review','හෘද සෞඛ්‍යය','இதய நலம்'),
 diabetes:t('Type 2 diabetes review','දෙවන වර්ගයේ දියවැඩියාව','வகை 2 நீரிழிவு'),
 help:t('For adults. Choose “Not sure” if needed. This guide cannot diagnose or rule out illness.','වැඩිහිටියන් සඳහා පමණි. අවශ්‍ය නම් “විශ්වාස නැහැ” තෝරන්න. මෙය රෝග නිර්ණයක් නොවේ.','பெரியவர்களுக்கு மட்டும். தேவைப்பட்டால் “தெரியவில்லை” என்பதைத் தேர்வு செய்யவும். இது நோய் கண்டறியும் பரிசோதனை அல்ல.'),
 risk:t('Topics for your clinician','වෛද්‍යවරයා සමඟ කතා කරන්න','மருத்துவருடன் பேச வேண்டியவை'),
 context:t('Age and family or medical history','වයස සහ පවුල් හෝ වෛද්‍ය ඉතිහාසය','வயது மற்றும் குடும்ப அல்லது மருத்துவ வரலாறு'),
 habits:t('Habits and health measures','පුරුදු හා සෞඛ්‍ය මිනුම්','பழக்கங்களும் உடல்நல அளவீடுகளும்'),
 unknowns:t('Questions to clarify','තහවුරු කරගන්න','தெளிவுபடுத்த வேண்டியவை'),
 review:t('Review my answers','පිළිතුරු බලන්න','பதில்களைப் பார்க்கவும்'),
 privacy:t('Answers stay in this tab unless you save. Saving records only the date, review type and topic count or experimental score. This browser stores entries unencrypted. Avoid shared devices. PDFs include all answers.','සුරැකුවහොත් දිනය, වර්ගය සහ මාතෘකා ගණන හෝ ආකෘති අගය මෙහි ගබඩා වේ. අන් අය භාවිත කරන උපාංගවල සුරකින්න එපා. PDF එකේ සියලු පිළිතුරු ඇත.','சேமித்தால் தேதி, வகை மற்றும் தலைப்புகளின் எண்ணிக்கை அல்லது மாதிரி மதிப்பு இந்த உலாவியில் பாதுகாப்புக் குறியீடு இல்லாமல் இருக்கும். பகிரப்பட்ட சாதனத்தில் சேமிக்க வேண்டாம். PDF இல் எல்லா பதில்களும் இருக்கும்.')
};
export const topics = {
 smoking:t('Do you currently smoke?','ඔබ දැනට දුම් පානය කරනවාද?','தற்போது புகை பிடிக்கிறீர்களா?'),
 bp:t('Have you been told you have high blood pressure?','අධි රුධිර පීඩනය ඇති බව වෛද්‍යවරයකු පවසා තිබේද?','உங்களுக்கு உயர் இரத்த அழுத்தம் உள்ளதாகக் கூறப்பட்டதா?'),
 cholesterol:t('Have you been told you have high cholesterol?','කොලෙස්ටරෝල් වැඩි බව පවසා තිබේද?','கொழுப்பு அளவு அதிகம் எனக் கூறப்பட்டதா?'),
 diabetes:t('Have you been diagnosed with diabetes?','ඔබට දියවැඩියාව ඇති බව හඳුනාගෙන තිබේද?','உங்களுக்கு நீரிழிவு கண்டறியப்பட்டதா?'),
 activity:t('Do you get regular physical activity?','ඔබ නිතිපතා ශාරීරික ක්‍රියාකාරකම් කරනවාද?','தொடர்ந்து உடற்பயிற்சி செய்கிறீர்களா?'),
 family:t('Has a parent or sibling had heart disease?','මවට, පියාට හෝ සහෝදර සහෝදරියකට හෘද රෝග තිබේද?','பெற்றோர் அல்லது உடன்பிறந்தவருக்கு இதய நோய் இருந்ததா?'),
 pre:t('Have you been diagnosed with prediabetes?','පූර්ව දියවැඩියාව ඇති බව හඳුනාගෙන තිබේද?','உங்களுக்கு முன்நீரிழிவு கண்டறியப்பட்டதா?'),
 relative:t('Has a parent or sibling had type 2 diabetes?','මවට, පියාට හෝ සහෝදර සහෝදරියකට දෙවන වර්ගයේ දියවැඩියාව තිබේද?','பெற்றோர் அல்லது உடன்பிறந்தவருக்கு வகை 2 நீரிழிவு இருந்ததா?'),
 movement:t('Are you physically active at least three times a week?','සතියකට අවම වශයෙන් තුන් වරක් ශාරීරිකව ක්‍රියාශීලීද?','வாரத்தில் குறைந்தது மூன்று முறை உடற்பயிற்சி செய்கிறீர்களா?'),
 pregnancy:t('Have you ever had gestational diabetes?','ගර්භණී සමයේදී දියවැඩියාව තිබුණාද?','கர்ப்பகால நீரிழிவு இருந்ததா?'),
 weight:t('Has a clinician identified overweight or obesity?','වෛද්‍යවරයකු අධිබර හෝ ස්ථූලතාව ඇති බව පවසා තිබේද?','மருத்துவர் அதிக எடை அல்லது உடற்பருமன் இருப்பதாகக் கூறியுள்ளாரா?')
};
const activity=t('Ask what kind of physical activity is safe for you.','සුදුසු ශාරීරික ක්‍රියාකාරකම් ගැන අසන්න.','பாதுகாப்பான உடற்பயிற்சிகளைப் பற்றிக் கேளுங்கள்.');
export const advice = {
 smoking:t('Ask about support to quit smoking.','දුම්පානය නතර කිරීමට සහාය ගැන අසන්න.','புகை பிடிப்பதை நிறுத்த உதவி கேளுங்கள்.'),
 bp:t('Ask about your blood pressure monitoring plan.','රුධිර පීඩනය පරීක්ෂා කරන ආකාරය ගැන අසන්න.','இரத்த அழுத்தத்தைக் கண்காணிப்பது பற்றிக் கேளுங்கள்.'),
 cholesterol:t('Review your latest cholesterol results.','කොලෙස්ටරෝල් වාර්තාව ගැන කතා කරන්න.','கொழுப்புப் பரிசோதனை முடிவுகளைப் பற்றிப் பேசுங்கள்.'),
 diabetes:t('Ask how diabetes management fits into heart care.','දියවැඩියාව පාලනය හා හෘද සෞඛ්‍යය ගැන අසන්න.','நீரிழிவு கட்டுப்பாடும் இதய நலமும் பற்றிக் கேளுங்கள்.'),
 activity,movement:activity,
 family:t('Share relatives’ ages when heart disease was diagnosed.','ඥාතීන්ට හෘද රෝග හඳුනාගත් වයස සඳහන් කරන්න.','உறவினருக்கு இதய நோய் வந்த வயதைத் தெரிவிக்கவும்.'),
 pre:t('Discuss follow-up testing for prediabetes.','පූර්ව දියවැඩියා පරීක්ෂණ ගැන අසන්න.','முன்நீரிழிவுக்கான தொடர் பரிசோதனை பற்றிக் கேளுங்கள்.'),
 relative:t('Mention type 2 diabetes in your family.','පවුලේ දියවැඩියා ඉතිහාසය සඳහන් කරන්න.','குடும்ப நீரிழிவு வரலாற்றைக் கூறுங்கள்.'),
 pregnancy:t('Mention previous gestational diabetes.','ගර්භණී සමයේ දියවැඩියාව ගැන කියන්න.','கர்ப்பகால நீரிழிவு இருந்ததைத் தெரிவிக்கவும்.'),
 weight:t('Ask about support for healthy weight management.','බර පාලනයට සහාය ගැන අසන්න.','எடை மேலாண்மைக்கான உதவி பற்றிக் கேளுங்கள்.'),
 age:t('Discuss how age affects screening decisions.','වයස අනුව පරීක්ෂණ ගැන අසන්න.','வயதுக்கு ஏற்ற பரிசோதனை பற்றிக் கேளுங்கள்.')
};
