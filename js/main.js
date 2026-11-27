
// =========================
// 날씨 상태 분류
// =========================

function getWeatherInfo(code, isDay) {

    // 맑음
    if (code === 0) {
        return {
            theme: 'clear',
            description: '맑음',
            icon: isDay ? 'sun' : 'moon'
        };
    }

    // 구름 조금
    if ([1, 2].includes(code)) {
        return {
            theme: 'partly_cloudy',
            description: '구름 조금',
            icon: isDay ? 'cloud-sun' : 'cloud-moon'
        };
    }

    // 흐림
    if (code === 3) {
        return {
            theme: 'cloudy',
            description: '흐림',
            icon: 'cloud'
        };
    }

    // 안개
    if ([45, 48].includes(code)) {
        return {
            theme: 'fog',
            description: '안개',
            icon: 'cloud-fog'
        };
    }

    // 비
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
        return {
            theme: 'rain',
            description: '비',
            icon: 'cloud-rain'
        };
    }

    // 눈
    if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return {
            theme: 'snow',
            description: '눈',
            icon: 'snowflake'
        };
    }

    // 뇌우
    if ([95, 96, 99].includes(code)) {
        return {
            theme: 'thunder',
            description: '뇌우',
            icon: 'cloud-lightning'
        };
    }

    // 예외 처리
    return {
        theme: 'cloudy',
        description: '날씨 정보 없음',
        icon: 'cloud'
    };
}


// =========================
// 날씨 테마 적용
// =========================

function applyWeatherTheme(code, isDay) {

    const mainWeather = document.querySelector('.main_weather');
    const weatherIcon = document.querySelector('.weather_icon');
    const weatherDescription = document.querySelector('#weather_description');

    const weather = getWeatherInfo(code, isDay);

    // 기존 테마 클래스 제거
    mainWeather.classList.remove(
        'clear',
        'partly_cloudy',
        'cloudy',
        'rain',
        'snow',
        'thunder',
        'fog',
        'night'
    );

    // 현재 날씨 테마 적용
    mainWeather.classList.add(weather.theme);

    // 밤 테마 적용
    if (isDay === 0) {
        mainWeather.classList.add('night');
    }

    // 날씨 아이콘 변경
    weatherIcon.innerHTML = `
        <i data-lucide="${weather.icon}"></i>
    `;

    // 날씨 설명 변경
    weatherDescription.textContent = weather.description;

    // Lucide 아이콘 재생성
    if (window.lucide) {
        lucide.createIcons();
    }
}


// =========================
// 날씨 데이터 화면 출력
// =========================

function updateWeatherUI(data) {

    const current = data.current;
    const daily = data.daily;

    // 현재 기온
    document.querySelector('#current_temp').textContent =
        Math.round(current.temperature_2m);

    // 최고 기온
    document.querySelector('#max_temp').textContent =
        Math.round(daily.temperature_2m_max[0]);

    // 최저 기온
    document.querySelector('#min_temp').textContent =
        Math.round(daily.temperature_2m_min[0]);

    // 습도
    document.querySelector('#humidity').textContent =
        current.relative_humidity_2m;

    // 강수량
    document.querySelector('#precipitation').textContent =
        current.precipitation;

    // UV 지수
    document.querySelector('#uv_index').textContent =
        current.uv_index;

    // 일출
    document.querySelector('#sunrise').textContent =
        daily.sunrise[0].split('T')[1];

    // 일몰
    document.querySelector('#sunset').textContent =
        daily.sunset[0].split('T')[1];

    // 날씨 테마 변경
    applyWeatherTheme(
        current.weather_code,
        current.is_day
    );
}



// =========================
// API Settings
// =========================

const WEATHER_API =
    'https://api.open-meteo.com/v1/forecast';

const GEOCODING_API =
    'https://geocoding-api.open-meteo.com/v1/search';

const searchForm = document.querySelector('#search_form');
const searchInput = document.querySelector('#search_input');
const searchResults = document.querySelector('#search_results');
const locationButton = document.querySelector('#location_button');

let weatherRequestId = 0;
let searchRequestId = 0;


// =========================
// GPS 좌표 기반 지역명 조회
// =========================

async function getLocationName(lat, lng) {

    const params = new URLSearchParams({
        latitude: lat,
        longitude: lng,
        localityLanguage: 'ko'
    });

    const url =
        `https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`;

    try {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        console.log('지역 정보:', data);

        return data.city
            || data.locality
            || data.principalSubdivision
            || '지역명 확인 불가';

    } catch (error) {

        console.error('지역명 조회 실패:', error.message);

        return '지역명 확인 불가';

    }
}


// =========================
// 날씨 데이터 요청
// =========================

async function fetchWeather(
    lat,
    lng,
    locationName,
    isCurrentLocation = false
) {

    const requestId = ++weatherRequestId;

    const params = new URLSearchParams({
        latitude: lat,
        longitude: lng,

        current: [
            'temperature_2m',
            'relative_humidity_2m',
            'precipitation',
            'uv_index',
            'weather_code',
            'is_day'
        ].join(','),

        daily: [
            'temperature_2m_max',
            'temperature_2m_min',
            'sunrise',
            'sunset'
        ].join(','),

        timezone: 'auto',
        forecast_days: 1
    });

    try {

        const response = await fetch(
            `${WEATHER_API}?${params}`
        );

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        // 이전 요청 결과가 뒤늦게 적용되는 것을 방지
        if (requestId !== weatherRequestId) return;

        // 기존 날씨 UI 업데이트
        updateWeatherUI(data);

        
// 지역명 변경
document.querySelector('#location_name').textContent =
    locationName;

// 위치 상태 변경
document.querySelector('#location_type').textContent =
    isCurrentLocation ? '현재 위치' : '검색 지역';


        // 해당 지역의 날짜 표시
        const date = new Date();

        document.querySelector('#current_date').textContent =
            date.toLocaleDateString('ko-KR', {
                timeZone: data.timezone,
                month: 'long',
                day: 'numeric',
                weekday: 'long'
            });

        console.log('조회 지역:', locationName);
        console.log('위도:', lat);
        console.log('경도:', lng);
        console.log('날씨 데이터:', data);

    } catch (error) {

        if (requestId !== weatherRequestId) return;

        console.error('날씨 요청 실패:', error.message);

        alert('날씨 정보를 불러오지 못했습니다.');

    }
}



// =========================
// 현재 위치 날씨
// =========================

function getCurrentLocation() {

    const requestId = ++weatherRequestId;

    if (!navigator.geolocation) {
        console.warn('현재 환경에서 GPS를 사용할 수 없습니다.');
        return;
    }
    navigator.geolocation.getCurrentPosition(

        async (position) => {

            if (requestId !== weatherRequestId) return;

            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            // GPS 좌표로 실제 지역명 조회
            const locationName = await getLocationName(lat, lng);

            // 다른 지역을 선택한 경우 이전 요청 무시
            if (requestId !== weatherRequestId) return;

            // 현재 위치 날씨 요청
            fetchWeather(
                lat,
                lng,
                locationName,
                true
            );

        },

        (error) => {

            if (requestId !== weatherRequestId) return;

            console.error(
                '위치 확인 실패:',
                error.message
            );

            alert(
                '현재 위치를 확인할 수 없습니다. 지역을 검색해 주세요.'
            );

        },

        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }

    );
}



// =========================
// 검색 안내 메시지
// =========================

function showSearchMessage(message) {

    searchResults.replaceChildren();

    const element = document.createElement('p');

    element.className = 'search_message';
    element.textContent = message;

    searchResults.appendChild(element);
    searchResults.hidden = false;
}


// =========================
// 검색 결과 표시
// =========================

function renderSearchResults(results) {

    searchResults.replaceChildren();

    if (!results.length) {

        showSearchMessage('검색 결과가 없습니다.');
        return;

    }

    results.forEach((result) => {

        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'search_result_item';

        const icon = document.createElement('i');
        icon.setAttribute('data-lucide', 'map-pin');

        const textWrap = document.createElement('div');
        textWrap.className = 'search_result_text';

        const name = document.createElement('strong');
        name.textContent = result.name;

        const address = document.createElement('span');

        address.textContent = [
            result.secondaryName,
            result.secondaryCountry
        ].filter(Boolean).join(' · ');

        textWrap.append(name, address);
        button.append(icon, textWrap);

        // 지역 선택
        button.addEventListener('click', () => {

            cancelSearch();

            searchInput.value = '';
            searchResults.hidden = true;

            fetchWeather(
                result.latitude,
                result.longitude,
                result.name
            );

        });

        searchResults.appendChild(button);

    });

    searchResults.hidden = false;

    if (window.lucide) {
        lucide.createIcons();
    }
}


// =========================
// 지역 검색 API
// =========================

// 주요 국내 도시의 한글 검색 보조어 (API 조회용)
const koreanCities = {
    '서울': 'Seoul', '인천': 'Incheon', '부산': 'Busan',
    '대구': 'Daegu', '대전': 'Daejeon', '광주': 'Gwangju',
    '울산': 'Ulsan', '세종': 'Sejong', '제주': 'Jeju',
    '수원': 'Suwon', '성남': 'Seongnam', '고양': 'Goyang',
    '용인': 'Yongin', '창원': 'Changwon', '청주': 'Cheongju',
    '전주': 'Jeonju', '천안': 'Cheonan', '포항': 'Pohang',
    '춘천': 'Chuncheon', '강릉': 'Gangneung', '여수': 'Yeosu',
    '김포': 'Gimpo', '부천': 'Bucheon', '안산': 'Ansan'
};

// 해외 주요 도시 검색 보조어 (검색어 변환에만 사용)
const worldCities = {
    '도쿄': 'Tokyo', '오사카': 'Osaka', '런던': 'London',
    '파리': 'Paris', '뉴욕': 'New York', '로마': 'Rome',
    '베이징': 'Beijing', '상하이': 'Shanghai', '방콕': 'Bangkok',
    '싱가포르': 'Singapore', '시드니': 'Sydney', '홍콩': 'Hong Kong'
};

async function searchLocation(keyword) {
    const requestId = ++searchRequestId;
    keyword = keyword.trim().normalize('NFC');
    if (!keyword) { searchResults.hidden = true; return; }
    const korean = /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(keyword);
    const primary = korean ? 'ko' : 'en';
    const secondary = korean ? 'en' : 'ko';
    const aliases = Object.entries({...koreanCities, ...worldCities})
        .filter(([name]) => name.startsWith(keyword)).slice(0, 5);
    if (keyword.length < 2 && !aliases.length) {
        showSearchMessage('지역명을 2글자 이상 입력해 주세요.');
        return;
    }
    showSearchMessage('지역을 검색하고 있습니다.');

    async function query(name, language, domestic = false) {
        const params = new URLSearchParams({name, count: 10, language, format: 'json'});
        if (domestic) params.set('countryCode', 'KR');
        const response = await fetch(`${GEOCODING_API}?${params}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (data.error) throw new Error(data.reason || 'API 오류');
        return data.results || [];
    }

    try {
        const terms = aliases.map(([name, english]) => ({name: english, domestic: Object.hasOwn(koreanCities, name)}));
        if (keyword.length >= 2) terms.push({name: keyword, domestic: false});
        const pairs = await Promise.allSettled(terms.map(async term => {
            const [main, sub] = await Promise.all([
                query(term.name, primary, term.domestic),
                query(term.name, secondary, term.domestic)
            ]);
            const mainMap = new Map(main.map(row => [row.id, row]));
            const subMap = new Map(sub.map(row => [row.id, row]));
            return [...new Set([...mainMap.keys(), ...subMap.keys()])].map(id => {
                const m = mainMap.get(id);
                const t = subMap.get(id);
                const row = m || t;
                return {...row, name: m?.name || row.name,
                    secondaryName: t?.name || row.name,
                    secondaryCountry: t?.country || row.country};
            });
        }));
        if (requestId !== searchRequestId) return;
        const successful = pairs.filter(pair => pair.status === 'fulfilled');
        if (!successful.length) throw pairs[0].reason;
        const results = [...new Map(successful.flatMap(pair => pair.value).map(row => [row.id, row])).values()].slice(0, 10);
        console.log('다국어 지역 검색:', keyword, results);
        renderSearchResults(results);
    } catch (error) {
        if (requestId !== searchRequestId) return;
        console.error('지역 검색 실패:', error);
        showSearchMessage(`지역 검색 실패: ${error.message}`);
    }
}


// =========================
// 검색 자동완성 및 이벤트
// =========================
let searchTimer;
const SEARCH_DELAY = 300;

function cancelSearch() {
    clearTimeout(searchTimer);
    searchRequestId++;
}

function scheduleSearch() {
    cancelSearch();
    const keyword = searchInput.value.trim();
    searchResults.hidden = true;
    if (!keyword) return;
    searchTimer = setTimeout(() => {
        console.log('자동완성 검색어:', keyword);
        searchLocation(keyword);
    }, SEARCH_DELAY);
}

// 한글 조합 중에도 입력이 멈추면 검색 가능
searchInput.addEventListener('input', scheduleSearch);
searchInput.addEventListener('compositionend', scheduleSearch);

searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    cancelSearch();
    searchLocation(searchInput.value.trim());
});

locationButton.addEventListener('click', () => {
    cancelSearch();
    searchInput.value = '';
    searchResults.hidden = true;
    getCurrentLocation();
});

document.addEventListener('click', (event) => {
    if (!event.target.closest('.search_wrap')) {
        cancelSearch();
        searchResults.hidden = true;
    }
});

searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        cancelSearch();
        searchResults.hidden = true;
    }
});

getCurrentLocation();
