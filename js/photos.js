/* 코스 풍경 사진 — 달리면서 보는 길·풍경 사진만 직접 골라 둔 목록 (행사·인물·지도·항공 사진 제외), Wikimedia Commons
 * 각 사진의 저작자·라이선스는 credit·license, 원본은 page. PC 화면 폰 바깥 배경에 깔리고, 「바꿔요」로 같은 코스의 다음 사진으로 넘긴다.
 * 경춘선숲길(easy)은 숲길 자체를 찍은 자유 라이선스 사진이 없어, 코스 도착점 화랑대철도공원(옛 화랑대역 역사와 전시된 노면전차) 사진을 쓴다.
 * 사진 목록이 비어 있는 코스는 코스 경로 그래픽이 배경이 된다.
 */
const PHOTO_SETS = {
"easy": [{"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/20180106_Korail_Hwarangdae_Stn.-1.jpg/1280px-20180106_Korail_Hwarangdae_Stn.-1.jpg", "credit": "Sim1992", "license": "CC BY-SA 4.0", "page": "https://commons.wikimedia.org/wiki/File:20180106_Korail_Hwarangdae_Stn.-1.jpg"}, {"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/20180106_Korail_Hwarangdae_Stn.-2.jpg/1280px-20180106_Korail_Hwarangdae_Stn.-2.jpg", "credit": "Sim1992", "license": "CC BY-SA 4.0", "page": "https://commons.wikimedia.org/wiki/File:20180106_Korail_Hwarangdae_Stn.-2.jpg"}, {"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/20180106_Hiroshima_electric_railway_900_series_No.906_streetcar_side.jpg/1280px-20180106_Hiroshima_electric_railway_900_series_No.906_streetcar_side.jpg", "credit": "Sim1992", "license": "CC BY-SA 4.0", "page": "https://commons.wikimedia.org/wiki/File:20180106_Hiroshima_electric_railway_900_series_No.906_streetcar_side.jpg"}, {"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/20180106_Hiroshima_electric_railway_900_series_No.906_streetcar_front.jpg/1280px-20180106_Hiroshima_electric_railway_900_series_No.906_streetcar_front.jpg", "credit": "Sim1992", "license": "CC BY-SA 4.0", "page": "https://commons.wikimedia.org/wiki/File:20180106_Hiroshima_electric_railway_900_series_No.906_streetcar_front.jpg"}, {"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/Korail_Hwarangdae_Station.jpg/1280px-Korail_Hwarangdae_Station.jpg", "credit": "Integral", "license": "CC BY-SA 3.0", "page": "https://commons.wikimedia.org/wiki/File:Korail_Hwarangdae_Station.jpg"}],
"cheonggye": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Cheonggyecheon_playing_with_water_II.jpg/1280px-Cheonggyecheon_playing_with_water_II.jpg",
"credit": "Smiley.toerist",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Cheonggyecheon_playing_with_water_II.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/Cheonggyecheon_stream_%281510072356%29.jpg/1280px-Cheonggyecheon_stream_%281510072356%29.jpg",
"credit": "Francisco Anzola",
"license": "CC BY 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Cheonggyecheon_stream_(1510072356).jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Cheonggyecheon_2008-04-21.jpg/1280px-Cheonggyecheon_2008-04-21.jpg",
"credit": "Gaël Chardon",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Cheonggyecheon_2008-04-21.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/Cheonggyecheon-Dongdaemun_section.JPG/1280px-Cheonggyecheon-Dongdaemun_section.JPG",
"credit": "圍棋一級",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Cheonggyecheon-Dongdaemun_section.JPG"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/20240413_Cheonggyecheon.jpg/1280px-20240413_Cheonggyecheon.jpg",
"credit": "Jjw",
"license": "CC BY 4.0",
"page": "https://commons.wikimedia.org/wiki/File:20240413_Cheonggyecheon.jpg"
}
],
"seokchon": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%283%29.jpg/1280px-%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%283%29.jpg",
"credit": "Jocelyndurrey",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_(3).jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%EA%B8%B8_%283%29.jpg/1280px-%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%EA%B8%B8_%283%29.jpg",
"credit": "Jocelyndurrey",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%EA%B8%B8_(3).jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%EA%B8%B8_%281%29.jpg/1280px-%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%EA%B8%B8_%281%29.jpg",
"credit": "Jocelyndurrey",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%EA%B8%B8_(1).jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%EA%B8%B8_%285%29.jpg/1280px-%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%EA%B8%B8_%285%29.jpg",
"credit": "Jocelyndurrey",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%EA%B8%B8_(5).jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%282%29.jpg/1280px-%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%282%29.jpg",
"credit": "Jocelyndurrey",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_(2).jpg"
}
],
"normal": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Hangang_Park_%2869068419%29.jpeg/1280px-Hangang_Park_%2869068419%29.jpeg",
"credit": "Jaeseop An",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Hangang_Park_(69068419).jpeg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/Lover_%2869068039%29.jpeg/1280px-Lover_%2869068039%29.jpeg",
"credit": "Jaeseop An",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Lover_(69068039).jpeg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/ba/Banpo_Moonlight_Rainbow_Fountain.jpg/1280px-Banpo_Moonlight_Rainbow_Fountain.jpg",
"credit": "Cookinu",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Banpo_Moonlight_Rainbow_Fountain.jpg"
}
],
"yeouido": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Banks_of_the_Han_River-_Seoul_-_panoramio.jpg/1280px-Banks_of_the_Han_River-_Seoul_-_panoramio.jpg",
"credit": "Raki_Man",
"license": "CC BY 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Banks_of_the_Han_River-_Seoul_-_panoramio.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Seoul_Building63.jpg/1280px-Seoul_Building63.jpg",
"credit": "Pavel Kanzelsberger",
"license": "Public domain",
"page": "https://commons.wikimedia.org/wiki/File:Seoul_Building63.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/November_2019_Yeouido_02.jpg/1280px-November_2019_Yeouido_02.jpg",
"credit": "Willem van Valkenburg",
"license": "CC BY 2.0",
"page": "https://commons.wikimedia.org/wiki/File:November_2019_Yeouido_02.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/63_Building_and_Yeouido_Han_River_Park_at_Night.jpg/1280px-63_Building_and_Yeouido_Han_River_Park_at_Night.jpg",
"credit": "Patrick Park",
"license": "CC BY 2.0",
"page": "https://commons.wikimedia.org/wiki/File:63_Building_and_Yeouido_Han_River_Park_at_Night.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Yeouido%2C_Seoul.jpg/1280px-Yeouido%2C_Seoul.jpg",
"credit": "Brit in Seoul",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Yeouido,_Seoul.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/September_Asia_Backstrike_City_Seoul_Corea_-_Master_Asia_Photography_2012_-_panoramio_%2824%29.jpg/1280px-September_Asia_Backstrike_City_Seoul_Corea_-_Master_Asia_Photography_2012_-_panoramio_%2824%29.jpg",
"credit": "pictures Jettcom",
"license": "CC BY 3.0",
"page": "https://commons.wikimedia.org/wiki/File:September_Asia_Backstrike_City_Seoul_Corea_-_Master_Asia_Photography_2012_-_panoramio_(24).jpg"
}
],
"yangjae": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/%EC%84%9C%EC%9A%B8_%EA%B0%95%EB%82%A8%EC%9D%98_%ED%95%98%EC%B2%9C%EC%97%90_%EC%A1%B0%EC%84%B1%EB%90%9C_%EC%9E%90%EC%A0%84%EA%B1%B0%EA%B8%B8.JPG/1280px-%EC%84%9C%EC%9A%B8_%EA%B0%95%EB%82%A8%EC%9D%98_%ED%95%98%EC%B2%9C%EC%97%90_%EC%A1%B0%EC%84%B1%EB%90%9C_%EC%9E%90%EC%A0%84%EA%B1%B0%EA%B8%B8.JPG",
"credit": "Yt1646",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:%EC%84%9C%EC%9A%B8_%EA%B0%95%EB%82%A8%EC%9D%98_%ED%95%98%EC%B2%9C%EC%97%90_%EC%A1%B0%EC%84%B1%EB%90%9C_%EC%9E%90%EC%A0%84%EA%B1%B0%EA%B8%B8.JPG"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/BRINKHOFF_003230.jpg/1280px-BRINKHOFF_003230.jpg",
"credit": "Sven Brinkhoff",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:BRINKHOFF_003230.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/%EC%96%91%EC%9E%AC%EC%B2%9C_%EA%B3%BC%EC%B2%9C%EC%8B%9C_%EA%B5%AC%EA%B0%84.jpg/1280px-%EC%96%91%EC%9E%AC%EC%B2%9C_%EA%B3%BC%EC%B2%9C%EC%8B%9C_%EA%B5%AC%EA%B0%84.jpg",
"credit": "햄방이",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:%EC%96%91%EC%9E%AC%EC%B2%9C_%EA%B3%BC%EC%B2%9C%EC%8B%9C_%EA%B5%AC%EA%B0%84.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/%EA%B3%BC%EC%B2%9C%EC%8B%9C_%EC%96%91%EC%9E%AC%EC%B2%9C_%EB%B0%8F_%EA%B2%BD%EA%B8%B0%EB%8F%84%EB%A6%BD%EA%B3%BC%EC%B2%9C%EB%8F%84%EC%84%9C%EA%B4%8020150112049.jpg/1280px-%EA%B3%BC%EC%B2%9C%EC%8B%9C_%EC%96%91%EC%9E%AC%EC%B2%9C_%EB%B0%8F_%EA%B2%BD%EA%B8%B0%EB%8F%84%EB%A6%BD%EA%B3%BC%EC%B2%9C%EB%8F%84%EC%84%9C%EA%B4%8020150112049.jpg",
"credit": "최광모",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:%EA%B3%BC%EC%B2%9C%EC%8B%9C_%EC%96%91%EC%9E%AC%EC%B2%9C_%EB%B0%8F_%EA%B2%BD%EA%B8%B0%EB%8F%84%EB%A6%BD%EA%B3%BC%EC%B2%9C%EB%8F%84%EC%84%9C%EA%B4%8020150112049.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/20150127%EC%96%91%EC%9E%AC%EC%B2%9C_%EA%B3%BC%EC%B2%9C9.jpg/1280px-20150127%EC%96%91%EC%9E%AC%EC%B2%9C_%EA%B3%BC%EC%B2%9C9.jpg",
"credit": "최광모",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:20150127%EC%96%91%EC%9E%AC%EC%B2%9C_%EA%B3%BC%EC%B2%9C9.jpg"
}
],
"olympic": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Seoul_Olympic_Park_2017.jpg/1280px-Seoul_Olympic_Park_2017.jpg",
"credit": "Teemeah",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Seoul_Olympic_Park_2017.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/Seoul-Olympic.Park-04.jpg/1280px-Seoul-Olympic.Park-04.jpg",
"credit": "nagyman (Flickr)",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Seoul-Olympic.Park-04.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/Seoul_Olympic_Park_2017_3.jpg/1280px-Seoul_Olympic_Park_2017_3.jpg",
"credit": "Teemeah",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Seoul_Olympic_Park_2017_3.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b6/Seoul_Olympic_Park_2017_5.jpg/1280px-Seoul_Olympic_Park_2017_5.jpg",
"credit": "Teemeah",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Seoul_Olympic_Park_2017_5.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Seoul-Olympic.Park-fountain-01.jpg/1280px-Seoul-Olympic.Park-fountain-01.jpg",
"credit": "nagyman (Flickr)",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Seoul-Olympic.Park-fountain-01.jpg"
}
],
"hard": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Namsan_Afternoon_Stroll.jpg/1280px-Namsan_Afternoon_Stroll.jpg",
"credit": "Science Shrestha",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Namsan_Afternoon_Stroll.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Seoul_Tower_from_Namsan_Park_%289595148285%29.jpg/1280px-Seoul_Tower_from_Namsan_Park_%289595148285%29.jpg",
"credit": "travel oriented from Manila, Philippines",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Seoul_Tower_from_Namsan_Park_(9595148285).jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/S7300388.JPG/1280px-S7300388.JPG",
"credit": "Anthony Jackson",
"license": "Public domain",
"page": "https://commons.wikimedia.org/wiki/File:S7300388.JPG"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Namsan_Park_Orange_Leaves%2C_Seoul.jpg/1280px-Namsan_Park_Orange_Leaves%2C_Seoul.jpg",
"credit": "Ken Eckert",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Namsan_Park_Orange_Leaves,_Seoul.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Namsan_Park_Entrance.jpg/1280px-Namsan_Park_Entrance.jpg",
"credit": "Toobigtokale",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Namsan_Park_Entrance.jpg"
}
],
"inwang": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Korea-Seoul-Inwangsan-01.jpg/1280px-Korea-Seoul-Inwangsan-01.jpg",
"credit": "Gaël Chardon",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Korea-Seoul-Inwangsan-01.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Korea-Seoul-Inwangsan-04.jpg/1280px-Korea-Seoul-Inwangsan-04.jpg",
"credit": "Gaël Chardon",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Korea-Seoul-Inwangsan-04.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/Korea-Seoul-Inwangsan-08.jpg/1280px-Korea-Seoul-Inwangsan-08.jpg",
"credit": "Gaël Chardon",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Korea-Seoul-Inwangsan-08.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/Korea-Seoul-Inwangsan-06.jpg/1280px-Korea-Seoul-Inwangsan-06.jpg",
"credit": "Gaël Chardon",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Korea-Seoul-Inwangsan-06.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/Inwangsan_Mountain_20161102_09_%2830638578761%29.jpg/1280px-Inwangsan_Mountain_20161102_09_%2830638578761%29.jpg",
"credit": "Republic of Korea (Flickr)",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Inwangsan_Mountain_20161102_09_(30638578761).jpg"
}
],
"haneul": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Silver_grass_in_the_Sky_Park.jpg/1280px-Silver_grass_in_the_Sky_Park.jpg",
"credit": "Ji-soo Seo",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Silver_grass_in_the_Sky_Park.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Haneul-Park.jpg/1280px-Haneul-Park.jpg",
"credit": "Vanessaliam",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Haneul-Park.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Haneul-Park--reeds.jpg/1280px-Haneul-Park--reeds.jpg",
"credit": "Vanessaliam",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Haneul-Park--reeds.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/KOCIS_Korea_Autumn_SkyPark_20_%2810471401284%29.jpg/1280px-KOCIS_Korea_Autumn_SkyPark_20_%2810471401284%29.jpg",
"credit": "Korea.net / KOCIS (Jeon Han)",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:KOCIS_Korea_Autumn_SkyPark_20_(10471401284).jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/KOCIS_Korea_Autumn_SkyPark_15_%2810471587093%29.jpg/1280px-KOCIS_Korea_Autumn_SkyPark_15_%2810471587093%29.jpg",
"credit": "Korea.net / KOCIS (Jeon Han)",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:KOCIS_Korea_Autumn_SkyPark_15_(10471587093).jpg"
}
],
"anyang": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/b/b7/Anyangcheon%2C_Seoul.jpg",
"credit": "Brit in Seoul",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Anyangcheon,_Seoul.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/01/Anyangcheon_Stream_Walkway_in_Spring.jpg/1280px-Anyangcheon_Stream_Walkway_in_Spring.jpg",
"credit": "Shinfull",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:Anyangcheon_Stream_Walkway_in_Spring.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Anyangcheon_Willow_Trees.jpg/1280px-Anyangcheon_Willow_Trees.jpg",
"credit": "Ox1997cow",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Anyangcheon_Willow_Trees.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/230813_%EC%95%88%EC%96%91%EC%B2%9C_%EA%B8%B0%EC%95%84%EB%8C%80%EA%B5%90.jpg/1280px-230813_%EC%95%88%EC%96%91%EC%B2%9C_%EA%B8%B0%EC%95%84%EB%8C%80%EA%B5%90.jpg",
"credit": "Aspere",
"license": "CC0",
"page": "https://commons.wikimedia.org/wiki/File:230813_%EC%95%88%EC%96%91%EC%B2%9C_%EA%B8%B0%EC%95%84%EB%8C%80%EA%B5%90.jpg"
}
],
"dreamforest": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Pinkclouds%2C_Clementina.JPG/1280px-Pinkclouds%2C_Clementina.JPG",
"credit": "Clementina",
"license": "CC BY 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Pinkclouds,_Clementina.JPG"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Dream_Forest_Park.jpg/1280px-Dream_Forest_Park.jpg",
"credit": "Seongbin Im (Flickr)",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Dream_Forest_Park.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/%EB%B6%81%EC%84%9C%EC%9A%B8%EA%BF%88%EC%9D%98%EC%88%B2_%EC%95%84%ED%8A%B8%EC%84%BC%ED%84%B0%2C_%EC%A0%84%EB%A7%9D%EB%8C%80.JPG/1280px-%EB%B6%81%EC%84%9C%EC%9A%B8%EA%BF%88%EC%9D%98%EC%88%B2_%EC%95%84%ED%8A%B8%EC%84%BC%ED%84%B0%2C_%EC%A0%84%EB%A7%9D%EB%8C%80.JPG",
"credit": "lipot07",
"license": "CC BY 3.0",
"page": "https://commons.wikimedia.org/wiki/File:%EB%B6%81%EC%84%9C%EC%9A%B8%EA%BF%88%EC%9D%98%EC%88%B2_%EC%95%84%ED%8A%B8%EC%84%BC%ED%84%B0,_%EC%A0%84%EB%A7%9D%EB%8C%80.JPG"
}
],
"gwanak": [
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/%EA%B4%80%EC%95%85%EC%82%B0_%EC%84%9C%EC%9A%B8%EC%A0%84%EA%B2%BD_-_panoramio.jpg/1280px-%EA%B4%80%EC%95%85%EC%82%B0_%EC%84%9C%EC%9A%B8%EC%A0%84%EA%B2%BD_-_panoramio.jpg",
"credit": "冥想",
"license": "CC BY 3.0",
"page": "https://commons.wikimedia.org/wiki/File:%EA%B4%80%EC%95%85%EC%82%B0_%EC%84%9C%EC%9A%B8%EC%A0%84%EA%B2%BD_-_panoramio.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/20201006_%EA%B4%80%EC%95%85%EC%82%B0%EC%9E%85%EA%B5%AC.jpg/1280px-20201006_%EA%B4%80%EC%95%85%EC%82%B0%EC%9E%85%EA%B5%AC.jpg",
"credit": "Kth696586",
"license": "CC BY-SA 4.0",
"page": "https://commons.wikimedia.org/wiki/File:20201006_%EA%B4%80%EC%95%85%EC%82%B0%EC%9E%85%EA%B5%AC.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Gwanaksan_Seoul_KR.jpg/1280px-Gwanaksan_Seoul_KR.jpg",
"credit": "Wolfgang Schaefer",
"license": "CC BY-SA 3.0",
"page": "https://commons.wikimedia.org/wiki/File:Gwanaksan_Seoul_KR.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/%EA%B4%80%EC%95%85%EC%82%B0_%EB%8F%8C%ED%83%91_-_panoramio.jpg/1280px-%EA%B4%80%EC%95%85%EC%82%B0_%EB%8F%8C%ED%83%91_-_panoramio.jpg",
"credit": "冥想",
"license": "CC BY 3.0",
"page": "https://commons.wikimedia.org/wiki/File:%EA%B4%80%EC%95%85%EC%82%B0_%EB%8F%8C%ED%83%91_-_panoramio.jpg"
},
{
"src": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/Gwanaksan_Mountain_01_%2816741408044%29.jpg/1280px-Gwanaksan_Mountain_01_%2816741408044%29.jpg",
"credit": "Republic of Korea (Flickr)",
"license": "CC BY-SA 2.0",
"page": "https://commons.wikimedia.org/wiki/File:Gwanaksan_Mountain_01_(16741408044).jpg"
}
]
};
const PHOTOS = Object.fromEntries(Object.entries(PHOTO_SETS).map(([k, v]) => [k, v[0] || null]));
