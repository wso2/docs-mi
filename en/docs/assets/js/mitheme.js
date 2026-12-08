/*!
 * Copyright (c) 2024, WSO2 LLC. (http://www.wso2.com) All Rights Reserved.
 *
 * WSO2 LLC. licenses this file to you under the Apache License,
 * Version 2.0 (the "License"); you may not use this file except
 * in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied. See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

/*
* Handle opening external links in a new tab
*/
/* 
 * Initialize highlightjs 
 */
window.addEventListener("DOMContentLoaded", function () {
    hljs.initHighlightingOnLoad();
});
(function () {
    document.querySelectorAll('.tab-selector').forEach(function (tabSelector) {
        tabSelector.addEventListener('click', function (e) {
            // Show hide tab content next to the clicked tab
            var tabContentToShow = e.currentTarget.nextElementSibling;
            if (tabContentToShow.style.display === 'none') {
                tabContentToShow.style.display = 'block';
            } else {
                tabContentToShow.style.display = 'none';
            }
        });
    });
})();


// Initialize custom dropdown component

var dropdowns = document.getElementsByClassName('md-tabs__dropdown-link');
var dropdownItems = document.getElementsByClassName('mb-tabs__dropdown-item');

function indexInParent(node) {
    var children = node.parentNode.childNodes;
    var num = 0;
    for (var i = 0; i < children.length; i++) {
        if (children[i] == node) return num;
        if (children[i].nodeType == 1) num++;
    }
    return -1;
}

for (var i = 0; i < dropdowns.length; i++) {
    var el = dropdowns[i];
    var openClass = 'open';

    el.onclick = function () {
        if (this.parentElement.classList) {
            this.parentElement.classList.toggle(openClass);
        } else {
            var classes = this.parentElement.className.split(' ');
            var existingIndex = classes.indexOf(openClass);

            if (existingIndex >= 0)
                classes.splice(existingIndex, 1);
            else
                classes.push(openClass);

            this.parentElement.className = classes.join(' ');
        }
    };
};


/*
 * Reading versions
 */
var pageHeader = document.getElementById('page-header');
var docSetLang = pageHeader.getAttribute('data-lang');

(window.location.pathname.split('/')[1] !== docSetLang) ?
    docSetLang = '' :
    docSetLang = docSetLang + '/';

var docSetUrl = window.location.origin + '/' + docSetLang;
var request = new XMLHttpRequest();

request.open('GET', 'https://raw.githubusercontent.com/wso2/docs-mi/versions/en/docs/assets/versions.json', true);

request.onload = function() {
  if (request.status >= 200 && request.status < 400) {

      var data = JSON.parse(request.responseText);
      var dropdown =  document.getElementById('version-select-dropdown');
      var checkVersionsPage = document.getElementById('current-version-stable');

      /*
       * Appending versions to the version selector dropdown
       */
      if (dropdown){
          data.list.sort(function(a, b) {
              var aParts = a.split('.');
              var bParts = b.split('.');
              for (var i = 0; i < Math.max(aParts.length, bParts.length); i++) {
                  var aPart = parseInt(aParts[i]) || 0;
                  var bPart = parseInt(bParts[i]) || 0;
                  if (aPart !== bPart) return aPart - bPart;
              }
              return 0;
          }).forEach(function(key, index){
              var versionData = data.all[key];

              if(versionData) {
                  var liElem = document.createElement('li');
                  var currentPath = window.location.pathname;
                  var langPrefixLength = docSetLang ? docSetLang.length + 1 : 0;
                  var pathWithoutLang = currentPath.substring(langPrefixLength);
                  if (pathWithoutLang.startsWith('/')) pathWithoutLang = pathWithoutLang.substring(1);

                  var firstSlashIndex = pathWithoutLang.indexOf("/");
                  var pathWithoutVersion = (firstSlashIndex !== -1) ? pathWithoutLang.substring(firstSlashIndex) : "/";

                  var versionDoc = data.all[key].doc;
                  var docLinkType = versionDoc.split(':')[0];
                  var url = '';
                  var searchAndHash = window.location.search + window.location.hash;

                  if (docLinkType === 'https' || docLinkType === 'http') {
                      // For external links (older versions), go directly to the configured URL
                      url = versionDoc.replace(/\/$/, "") + pathWithoutVersion;
                  } else {
                      // Use the version number (key) instead of the 'doc' alias
                      url = docSetUrl + key + pathWithoutVersion;
                  }
                  url = url.replace(/\/$/, "") + searchAndHash;




                  liElem.className = 'md-tabs__item mb-tabs__dropdown';
                  liElem.innerHTML =  '<a href="'+ url+'">' + key + '</a>';

                  dropdown.insertBefore(liElem, dropdown.firstChild);
              }
          });

          var showAllLink = document.getElementById('show-all-versions-link');
          if (showAllLink) {
              showAllLink.setAttribute('href', docSetUrl + 'versions');
          }
      }

      /*
       * Appending versions to the version tables in versions page
       */
      if (checkVersionsPage){
          var previousVersions = [];

          Object.keys(data.all).forEach(function(key, index){
              if ((key !== data.current) && (key !== data['pre-release'])) {
                  var doc = data.all[key].doc;
                  var notes = data.all[key].notes;
                  var target = '_self';

                  if (doc.startsWith('http')) {
                      target = '_blank';
                  } else {
                      doc = (docSetUrl + key + '/' + doc).replace(/([^:]\/)\/+/g, "$1");
                  }

                  if (!notes.startsWith('http')) {
                      notes = (docSetUrl + key + '/' + notes).replace(/([^:]\/)\/+/g, "$1");
                  }

                  previousVersions.push('<tr>' +
                    '<th>' + key + '</th>' +
                        '<td>' +
                            '<a href="' + doc + '" target="' +
                                target + '">Documentation</a>' +
                        '</td>' +
                        '<td>' +
                            '<a href="' + notes + '" target="' +
                                target + '">Release Notes</a>' +
                        '</td>' +
                    '</tr>');
              }
          });

          // Past releases update
          document.getElementById('previous-versions').innerHTML =
                  previousVersions.join(' ');

          // Current released version update
          document.getElementById('current-version-number').innerHTML =
                  data.current;
          var docDocLink = docSetUrl + data.current;
          var docNotesLink = docSetUrl + data.current + '/' + data.all[data.current].notes.split('/').slice(1).join('/');

          document.getElementById('current-version-documentation-link')
                  .setAttribute('href', docDocLink);
          document.getElementById('current-version-release-notes-link')
                  .setAttribute('href', docNotesLink);

          // Pre-release version update
          document.getElementById('pre-release-version-documentation-link')
              .setAttribute('href', docSetUrl + 'next/');
      }

  } else {
      console.error("We reached our target server, but it returned an error");
  }
};


request.onerror = function() {
    console.error("There was a connection error of some sort");
};

request.send();