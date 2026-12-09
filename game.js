const API_BASE = 'http://101.132.62.62:4729';

let userId = '';
let currentRole = 'all'; // 当前角色：speaker、watcher 或 listener
let gameStatus = {
  speaker: '',
  watcher: '',
  listener: '',
  videoPlayTime: {
    time: 0,
    createTime: 0
  }
}
let roleListDom;
let speakerDom;
let watcherDom;
let listenerDom;
let lastFetchTime = 0;
let watcherMask;
let listenerMask;
let lastUpdateTime = 0;
let backDom;

function gameSetup() {
  roleListDom = document.querySelector('.role-list');
  speakerDom = document.querySelector('.speaker');
  watcherDom = document.querySelector('.watcher');
  listenerDom = document.querySelector('.listener');
  watcherMask = document.querySelector('.watcher-mask');
  listenerMask = document.querySelector('.listener-mask');
  backDom = document.querySelector('.back');

  // checkUserIdIsGen();
  userId = genUserId();

  console.log('user_id:', userId);
}

function gameDraw() {
  checkRoleList();
  checkSwitchRole();

  if (millis() - lastFetchTime > 2000 || lastFetchTime == 0) {
    fetchGameData();
    lastFetchTime = millis();
  }

  if (source.readyState) {
    if (currentRole == 'watcher' || currentRole == 'listener') {
      if (lastUpdateTime !== gameStatus.videoPlayTime.createTime && gameStatus.videoPlayTime.createTime != 0 && +new Date() - gameStatus.videoPlayTime.createTime < 5000) {
        changeTime(gameStatus.videoPlayTime.time);
        lastUpdateTime = gameStatus.videoPlayTime.createTime;

        if (currentRole == 'watcher') {
          if (source.paused) source.play();
        } else if (currentRole == 'listener') {
          if (source.muted) source.muted = false;
          if (source.paused) source.play();
        }
      }
    }
  }
}

function handleSpeaker(time) {
  fetch(API_BASE + '/api/videoPlayTime', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      time: time
    })
  })
    .then(response => {
      if (!response.ok) {
        throw new Error('网络响应异常');
      }
      return response.json();
    })
    .then(data => {
      console.log('发送视频播放时间成功:', data);
    })
    .catch(error => {
      console.error('发送视频播放时间时出错:', error);
    });
}

function checkSwitchRole() {
  if (gameStatus.speaker && gameStatus.speaker === userId && currentRole !== 'speaker') {
    switchRole('speaker');
  }
  if (gameStatus.watcher && gameStatus.watcher === userId && currentRole !== 'watcher') {
    switchRole('watcher');
  }
  if (gameStatus.listener && gameStatus.listener === userId && currentRole !== 'listener') {
    switchRole('listener');
  }

  if (gameStatus.speaker !== userId && gameStatus.watcher !== userId && gameStatus.listener !== userId) {
    switchRole('all');
  }
}

function switchRole(role) {
  currentRole = role;
  if (role === 'speaker') {
    if (watcherMask) {
      watcherMask.style.display = 'none';
    }
    if (listenerMask) {
      listenerMask.style.display = 'none';
    }
    backDom.style.display = 'block';
  } else if (role === 'watcher') {
    if (watcherMask) {
      watcherMask.style.display = 'block';
    }
    backDom.style.display = 'block';
  } else if (role === 'listener') {
    if (listenerMask) {
      listenerMask.style.display = 'block';
    }
    backDom.style.display = 'block';
  } else {
    if (watcherMask) {
      watcherMask.style.display = 'none';
    }
    if (listenerMask) {
      listenerMask.style.display = 'none';
    }
    backDom.style.display = 'none';
  }
}

function handleBack() {
  // 发送 POST 请求到 /api/clearRole 接口
  fetch(API_BASE + '/api/clearRole', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      user_id: userId
    })
  })
    .then(response => {
      if (!response.ok) {
        throw new Error('网络响应异常');
      }
      return response.json();
    })
    .then(data => {
      console.log('清除角色成功:', data);
      switchRole('all');
    })
    .catch(error => {
      console.error('清除角色时出错:', error);
    });
}

function regRole(role) {
  // 发送 POST 请求到 /api/regRole 接口
  fetch(API_BASE + '/api/regRole', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      role: role,
      user_id: userId
    })
  })
    .then(response => {
      if (!response.ok) {
        throw new Error('网络响应异常');
      }
      return response.json();
    })
    .then(data => {
      console.log('注册角色成功:', data);
      if (data.code === 200) {
        gameStatus = data.data;
        checkRoleList();
        switchRole(role);
      }
    })
    .catch(error => {
      console.error('注册角色时出错:', error);
    });
}

function checkRoleList() {
  if (currentRole == 'all') {
    speakerDom.style.display = gameStatus.speaker ? 'none' : 'block'
    watcherDom.style.display = gameStatus.watcher ? 'none' : 'block'
    listenerDom.style.display = gameStatus.listener ? 'none' : 'block'
  } else {
    speakerDom.style.display = 'none'
    watcherDom.style.display = 'none'
    listenerDom.style.display = 'none'
  }
}

function checkUserIdIsGen() {
  userId = localStorage.getItem('user_id')
  if (!userId) {
    userId = genUserId();
    localStorage.setItem('user_id', userId);
  }
}

function genUserId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function fetchGameData() {
  // 使用 fetch API 获取 /api/gameStatus 的数据
  fetch(API_BASE + '/api/gameStatus?user_id=' + userId)
    .then(response => {
      if (!response.ok) {
        throw new Error('网络响应异常');
      }
      return response.json();
    })
    .then(data => {
      console.log('获取到的游戏状态数据:', data);
      // 这里可以添加处理游戏状态数据的逻辑
      gameStatus = data;
    })
    .catch(error => {
      console.error('获取游戏状态数据时出错:', error);
    });
}